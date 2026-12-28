import { randomUUID } from "crypto";

import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftPhotoNotFoundError,
} from "@/features/draft/errors";
import { assertDraftPhotoOwner } from "@/features/draft/lib/assertDraftPhotoOwner";
import { assertValidPhotoFile } from "@/features/draft/lib/assertValidPhotoFile";
import { getPhotoFileExtension } from "@/features/draft/lib/getPhotoFileExtension";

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
    where: { id: photoId },
    include: {
      draft: { select: { status: true, userId: true, deletedAt: true } },
    },
  });

  if (!photo) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.deletedAt) throw new DraftPhotoNotFoundError(photoId);
  assertDraftPhotoOwner(photoId, photo.draft.userId, currentUserId);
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
    where: { id: photoId },
    include: {
      draft: { select: { status: true, userId: true, deletedAt: true } },
    },
  });

  if (!photo) throw new DraftPhotoNotFoundError(photoId);
  if (photo.draft.deletedAt) throw new DraftPhotoNotFoundError(photoId);
  assertDraftPhotoOwner(photoId, photo.draft.userId, currentUserId);
  if (photo.draft.status !== "editing")
    throw new DraftNotEditableError(photoId);

  await deleteDraftPhoto(supabase, photo.storagePath);

  // 정책: 사진을 교체하면 새 사진으로 다시 자동 크롭한다. (crop은 클라이언트가 계산해 보낸다)
  const updated = await prisma.draftPhoto.update({
    where: { id: photoId },
    data: { storagePath: path, crop },
  });

  return toDraftPhoto(supabase, updated);
}
