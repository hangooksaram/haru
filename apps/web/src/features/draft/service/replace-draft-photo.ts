import { randomUUID } from "crypto";

import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftPhotoNotFoundError,
} from "@/features/draft/errors";
import { assertDraftPhotoPath } from "@/features/draft/lib/assertDraftPhotoPath";
import { assertValidPhotoFile } from "@/features/draft/lib/assertValidPhotoFile";
import { getPhotoFileExtension } from "@/features/draft/lib/getPhotoFileExtension";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";

import {
  createDraftPhotoUploadUrl,
  deleteDraftPhoto,
} from "./draft-photo-storage";
import { toDraftPhoto } from "./to-draft-photo";

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type PhotoFileMeta = {
  contentType: string;
  size: number;
};

export async function createReplaceDraftPhotoUploadUrl(
  supabase: SupabaseClient,
  photoId: string,
  file: PhotoFileMeta,
  currentUserId: string | null,
): Promise<{ path: string; token: string }> {
  assertValidPhotoFile(file);

  const photo = await prisma.draftPhoto.findUnique({
    where: { id: photoId, draft: ownedDraftWhere(currentUserId) },
    include: {
      draft: { select: { status: true, deletedAt: true } },
    },
  });

  if (!photo) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.deletedAt) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.status !== "editing")
    throw new DraftNotEditableError(photoId);

  const path = `${photo.draftId}/${randomUUID()}.${getPhotoFileExtension(file.contentType)}`;
  const { token } = await createDraftPhotoUploadUrl(supabase, path);

  return { path, token };
}

export async function confirmReplaceDraftPhoto(
  supabase: SupabaseClient,
  photoId: string,
  path: string,
  crop: PhotoCrop,
  currentUserId: string | null,
): Promise<DraftPhoto> {
  const photo = await prisma.draftPhoto.findUnique({
    where: { id: photoId, draft: ownedDraftWhere(currentUserId) },
    include: {
      draft: { select: { status: true, deletedAt: true } },
    },
  });

  if (!photo) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.deletedAt) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.status !== "editing")
    throw new DraftNotEditableError(photoId);

  assertDraftPhotoPath(photo.draftId, path);

  // 정책: 사진을 교체하면 새 사진으로 다시 자동 크롭한다. (crop은 클라이언트가 계산해 보낸다)
  const updated = await prisma.draftPhoto.update({
    where: { id: photoId },
    data: { storagePath: path, crop },
  });

  // 같은 확정 요청이 다시 오면 기존 경로가 곧 새 사진이므로 지우지 않는다.
  if (photo.storagePath !== path) {
    await deletePreviousPhotoSafely(supabase, photo.storagePath);
  }

  return toDraftPhoto(supabase, updated);
}

// 기존 파일을 못 지워도 교체는 이미 저장됐으므로 실패시키지 않는다.
async function deletePreviousPhotoSafely(
  supabase: SupabaseClient,
  path: string,
): Promise<void> {
  try {
    await deleteDraftPhoto(supabase, path);
  } catch (error) {
    console.error(
      "[confirmReplaceDraftPhoto] previous photo delete failed",
      path,
      error,
    );
  }
}
