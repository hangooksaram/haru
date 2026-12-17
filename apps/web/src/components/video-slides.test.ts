import { describe, expect, it } from "vitest";

import { getNextSlideIndex, getPrevSlideIndex } from "./video-slides";

describe("슬라이드 순서", () => {
  it("다음 영상으로 넘어가고, 마지막 영상 다음은 첫 영상이다", () => {
    expect(getNextSlideIndex(0, 4)).toBe(1);
    expect(getNextSlideIndex(3, 4)).toBe(0);
  });

  it("이전 영상으로 넘어가고, 첫 영상 이전은 마지막 영상이다", () => {
    expect(getPrevSlideIndex(2, 4)).toBe(1);
    expect(getPrevSlideIndex(0, 4)).toBe(3);
  });
});
