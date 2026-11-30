import type { VideoStatus } from "@haru/db";

export type VideoWebhookAction = "succeed" | "fail" | "ignore";

// 정책: 제작 상태는 제작 중 / 완료 / 실패로 구분한다.
// 제작 중인 row에 온 완료·실패 알림만 반영한다. 이미 끝난 row에 온 알림은 중복 알림이므로 무시하고,
// Creatomate의 다른 상태(planned / waiting / transcribing / rendering)는 저장하지 않는다.
export function decideVideoWebhookAction(
  currentStatus: VideoStatus,
  renderStatus: string,
): VideoWebhookAction {
  if (currentStatus !== "rendering") return "ignore";
  if (renderStatus === "succeeded") return "succeed";
  if (renderStatus === "failed") return "fail";
  return "ignore";
}
