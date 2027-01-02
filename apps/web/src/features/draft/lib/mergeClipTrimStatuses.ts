import type { DraftClip } from "@/features/draft/types";

function getFilePath({ url }: DraftClip): string {
  return url.split("?")[0];
}

// 다시 조회한 자르기 상태만 반영한다. 주소까지 바꾸면 서명이 새로 붙어 화면의 영상을 다시 받는다.
// 조회하는 동안 교체하거나 구간을 바꾼 클립은 이전 상태일 수 있으므로 그대로 둔다.
export function mergeClipTrimStatuses(
  clips: DraftClip[],
  freshClips: DraftClip[],
): DraftClip[] {
  return clips.map((clip) => {
    const fresh = freshClips.find(
      (item) =>
        item.name === clip.name &&
        getFilePath(item) === getFilePath(clip) &&
        item.startTime === clip.startTime,
    );

    return fresh ? { ...clip, trimStatus: fresh.trimStatus } : clip;
  });
}
