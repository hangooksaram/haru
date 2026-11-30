import { buildVideoModifications } from "@/features/video/service/build-video-modifications";
import {
  requestCreatomateDryRun,
  type DryRunResult,
} from "@/features/video/service/creatomate-dry-run";

import type { VideoModificationsSource } from "@/features/video/service/build-video-modifications";
import type { SupabaseClient } from "@supabase/supabase-js";

type VideoRequestDraft = VideoModificationsSource & {
  templateId: string;
};

// 주문 생성 직전 사전 검증. valid: false / warnings 처리는 남은 과제라 결과를 그대로 돌려준다.
// supabase는 호출자의 세션 클라이언트다(세션 없는 호출 경로 처리는 남은 과제).
export async function validateVideoRequest(
  supabase: SupabaseClient,
  draft: VideoRequestDraft,
): Promise<DryRunResult> {
  const modifications = await buildVideoModifications(supabase, draft);

  return requestCreatomateDryRun(draft.templateId, modifications);
}
