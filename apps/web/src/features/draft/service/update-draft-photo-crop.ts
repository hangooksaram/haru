import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftPhotoNotFoundError,
} from "@/features/draft/errors";
import { assertDraftPhotoOwner } from "@/features/draft/lib/assertDraftPhotoOwner";

import { toDraftPhoto } from "./to-draft-photo";

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

// 정책: 원본 사진은 그대로 두고 크롭 영역만 저장해, 유저가 나중에 다시 조정할 수 있게 한다.
export async function updateDraftPhotoCrop(
  supabase: SupabaseClient,
  photoId: string,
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

  const updated = await prisma.draftPhoto.update({
    where: { id: photoId },
    data: { crop },
  });

  return toDraftPhoto(supabase, updated);
}
