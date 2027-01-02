import { prisma } from "@haru/db";

import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";

import { deleteDraftClipFiles } from "./draft-clip-storage";
import { deleteDraftPhoto } from "./draft-photo-storage";

import type { SupabaseClient } from "@supabase/supabase-js";

export async function deleteDraft(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<boolean> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: { photos: true, clips: true },
  });

  if (!draft) return false;

  await Promise.all([
    ...draft.photos.map((photo) =>
      deleteDraftPhoto(supabase, photo.storagePath),
    ),
    deleteDraftClipFiles(
      draft.clips.flatMap((clip) => [
        clip.storagePath,
        clip.trimmedStoragePath,
      ]),
    ),
  ]);
  await prisma.draft.delete({ where: { id: draftId } });

  return true;
}
