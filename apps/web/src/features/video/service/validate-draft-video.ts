import { prisma } from "@haru/db";

import { DraftNotFoundError } from "@/features/draft/errors";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { isVideoRequestValid } from "@/features/video/lib/isVideoRequestValid";
import { validateVideoRequest } from "@/features/video/service/validate-video-request";

import type { VideoRequestValidation } from "@/features/video/types";
import type { SupabaseClient } from "@supabase/supabase-js";

// 정책: /payment 입장 시 서버가 영상 요청 내용을 검증한다.
export async function validateDraftVideo(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<VideoRequestValidation> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: { photos: true },
  });

  if (!draft) throw new DraftNotFoundError(draftId);

  const result = await validateVideoRequest(supabase, {
    templateId: draft.templateId,
    texts: draft.texts as { name: string; text: string }[],
    photos: draft.photos,
  });

  return { passed: isVideoRequestValid(result), errors: result.errors };
}
