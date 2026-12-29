import { startVideoRender } from "@/features/video/service/start-video-render";

import type { SupabaseClient } from "@supabase/supabase-js";

// 결제 완료된 주문의 영상 제작을 시작한다. 이미 시작했으면 아무것도 하지 않는다.
// 제작 요청이 실패해도 결제 확정은 실패시키지 않는다. 실패 내용은 videos row에 남는다.
export async function startPaidOrderVideo(
  supabase: SupabaseClient,
  orderId: string,
): Promise<void> {
  try {
    await startVideoRender(supabase, orderId);
  } catch (error) {
    console.error("[startPaidOrderVideo] failed", orderId, error);
  }
}
