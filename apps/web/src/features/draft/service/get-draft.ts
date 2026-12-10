import { prisma } from "@haru/db";

import { assertDraftOwner } from "@/features/draft/lib/assertDraftOwner";
import { resolveDraftResumeStep } from "@/features/draft/lib/resolveDraftResumeStep";

import { toDraftPhoto } from "./to-draft-photo";

import type { Draft, DraftSavedText } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getDraft(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<Draft | null> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId },
    include: {
      photos: { orderBy: { position: "asc" } },
      template: { select: { name: true, elements: true } },
    },
  });

  if (!draft) return null;
  if (draft.deletedAt) return null;

  assertDraftOwner(draftId, draft.userId, currentUserId);

  const photos = await Promise.all(
    draft.photos.map((photo) => toDraftPhoto(supabase, photo)),
  );

  return {
    id: draft.id,
    templateId: draft.templateId,
    templateName: draft.template.name,
    status: draft.status,
    photos,
    texts: draft.texts as DraftSavedText[],
    lastStep: draft.lastStep,
    resumeStep: resolveDraftResumeStep({
      lastStep: draft.lastStep,
      templateElements: draft.template.elements,
      texts: draft.texts as DraftSavedText[],
      photoNames: draft.photos.map(({ name }) => name),
    }),
  };
}
