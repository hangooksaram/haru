import type { ClipTrimStatus } from "@/features/draft/types";

// 자르기 함수의 최대 실행 시간(5분)보다 길게 잡는다.
const TRIM_TIMEOUT_MS = 6 * 60 * 1000;

// 자르는 도중에 서버가 종료되면 상태가 trimming에 머문다. 유저가 다시 시도할 수 있게 실패로 본다.
export function resolveClipTrimStatus(
  clip: { trimStatus: ClipTrimStatus; updatedAt: Date },
  now: Date,
): ClipTrimStatus {
  const isTimedOut =
    clip.trimStatus === "trimming" &&
    now.getTime() - clip.updatedAt.getTime() > TRIM_TIMEOUT_MS;

  return isTimedOut ? "failed" : clip.trimStatus;
}
