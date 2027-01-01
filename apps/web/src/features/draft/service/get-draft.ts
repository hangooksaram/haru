import { prisma } from "@haru/db";

import { findFilledClipNames } from "@/features/draft/lib/findFilledClipNames";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { resolveDraftResumeStep } from "@/features/draft/lib/resolveDraftResumeStep";

import { toDraftClip } from "./to-draft-clip";
import { toDraftPhoto } from "./to-draft-photo";

import type { Draft, DraftSavedText } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getDraft(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<Draft | null> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: {
      photos: { orderBy: { position: "asc" } },
      clips: true,
      template: { select: { name: true, elements: true } },
    },
  });

  if (!draft) return null;

  const photos = await Promise.all(
    draft.photos.map((photo) => toDraftPhoto(supabase, photo)),
  );
  const clips = await Promise.all(draft.clips.map(toDraftClip));

  return {
    id: draft.id,
    templateId: draft.templateId,
    templateName: draft.template.name,
    status: draft.status,
    photos,
    clips,
    texts: draft.texts as DraftSavedText[],
    lastStep: draft.lastStep,
    resumeStep: resolveDraftResumeStep({
      lastStep: draft.lastStep,
      templateElements: draft.template.elements,
      texts: draft.texts as DraftSavedText[],
      photoNames: draft.photos.map(({ name }) => name),
      clipNames: findFilledClipNames(draft.clips, new Date()),
    }),
  };
}
