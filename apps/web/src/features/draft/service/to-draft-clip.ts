import { resolveClipTrimStatus } from "@/features/draft/lib/resolveClipTrimStatus";

import { getDraftClipSignedUrl } from "./draft-clip-storage";

import type { ClipTrimStatus, DraftClip } from "@/features/draft/types";

type DraftClipRow = {
  name: string;
  storagePath: string;
  startTime: number;
  trimStatus: ClipTrimStatus;
  updatedAt: Date;
};

// draft_clips 행을 화면에 내려줄 클립으로 바꾼다.
export async function toDraftClip(row: DraftClipRow): Promise<DraftClip> {
  return {
    name: row.name,
    url: await getDraftClipSignedUrl(row.storagePath),
    startTime: row.startTime,
    trimStatus: resolveClipTrimStatus(row, new Date()),
  };
}
