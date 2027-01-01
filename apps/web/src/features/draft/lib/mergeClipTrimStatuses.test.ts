import { describe, expect, it } from "vitest";

import { mergeClipTrimStatuses } from "./mergeClipTrimStatuses";

import type { DraftClip } from "@/features/draft/types";

const CLIP: DraftClip = {
  name: "clip_1",
  url: "https://r2.example/a.mp4?sig=old",
  startTime: 0,
  trimStatus: "trimming",
};

describe("mergeClipTrimStatuses", () => {
  it("자르기가 끝나면 상태만 바꾸고 재생 중인 영상 주소는 그대로 둔다", () => {
    const fresh: DraftClip = {
      ...CLIP,
      url: "https://r2.example/a.mp4?sig=new",
      trimStatus: "ready",
    };

    expect(mergeClipTrimStatuses([CLIP], [fresh])).toEqual([
      { ...CLIP, trimStatus: "ready" },
    ]);
  });

  it("조회하는 동안 교체하거나 구간을 바꾼 클립에는 이전 상태를 반영하지 않는다", () => {
    const replaced = { ...CLIP, url: "https://r2.example/b.mp4?sig=old" };
    const adjusted = { ...CLIP, startTime: 4 };
    const stale: DraftClip = { ...CLIP, trimStatus: "ready" };

    expect(mergeClipTrimStatuses([replaced], [stale])).toEqual([replaced]);
    expect(mergeClipTrimStatuses([adjusted], [stale])).toEqual([adjusted]);
  });
});
