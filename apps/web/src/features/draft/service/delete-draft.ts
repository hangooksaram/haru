import { prisma } from "@haru/db";

import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";

import { deleteDraftPhoto } from "./draft-photo-storage";

import type { SupabaseClient } from "@supabase/supabase-js";

export async function deleteDraft(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<boolean> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: { photos: true },
  });

  if (!draft) return false;
  if (draft.deletedAt) return false;

  await Promise.all(
    draft.photos.map((photo) => deleteDraftPhoto(supabase, photo.storagePath)),
  );
  await prisma.draft.delete({ where: { id: draftId } });

  return true;
}
