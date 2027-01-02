import { describe, expect, it } from "vitest";

import {
  assertClipLongEnough,
  assertClipNotTooLong,
} from "./assertClipLongEnough";

describe("assertClipLongEnough", () => {
  it("자리보다 짧은 영상은 거부하고 필요한 길이를 안내한다", () => {
    expect(() => assertClipLongEnough(2.5, 3)).toThrow(
      "영상 길이가 부족해요. 3초 이상의 영상을 올려 주세요.",
    );
    expect(() => assertClipLongEnough(3, 3)).not.toThrow();
  });

  it("50초를 넘는 영상은 거부하고 이유를 안내한다", () => {
    expect(() => assertClipNotTooLong(51)).toThrow(
      "50초 이하의 영상을 올려 주세요.",
    );
    expect(() => assertClipNotTooLong(50)).not.toThrow();
  });
});
