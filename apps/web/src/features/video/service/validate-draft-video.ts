import { prisma } from "@haru/db";

import { DraftNotFoundError } from "@/features/draft/errors";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { resolveClipTrimStatus } from "@/features/draft/lib/resolveClipTrimStatus";
import { findVideoRequestErrors } from "@/features/video/lib/findVideoRequestErrors";

import type { DraftSavedText } from "@/features/draft/types";
import type { VideoRequestValidation } from "@/features/video/types";

// 정책: /payment 입장 시 서버가 영상 요청 내용을 검증한다.
export async function validateDraftVideo(
  draftId: string,
  currentUserId: string | null,
): Promise<VideoRequestValidation> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    select: {
      texts: true,
      photos: { select: { name: true } },
      clips: { select: { name: true, trimStatus: true, updatedAt: true } },
      template: { select: { elements: true } },
    },
  });

  if (!draft) throw new DraftNotFoundError(draftId);

  const { errors, isWaitingForClips } = findVideoRequestErrors({
    templateElements: draft.template.elements,
    texts: draft.texts as DraftSavedText[],
    photoNames: draft.photos.map(({ name }) => name),
    clips: draft.clips.map((clip) => ({
      name: clip.name,
      trimStatus: resolveClipTrimStatus(clip, new Date()),
    })),
  });

  return { passed: errors.length === 0, errors, isWaitingForClips };
}
