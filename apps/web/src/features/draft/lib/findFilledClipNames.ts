import { resolveClipTrimStatus } from "@/features/draft/lib/resolveClipTrimStatus";

import type { ClipTrimStatus } from "@/features/draft/types";

type ClipRow = { name: string; trimStatus: ClipTrimStatus; updatedAt: Date };

// 정책: 자르는 중인 자리는 채운 것으로 보고, 실패한 자리는 채우지 않은 것으로 본다.
export function findFilledClipNames(clips: ClipRow[], now: Date): string[] {
  return clips
    .filter((clip) => resolveClipTrimStatus(clip, now) !== "failed")
    .map(({ name }) => name);
}
