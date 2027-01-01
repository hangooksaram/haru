import { describe, expect, it } from "vitest";

import { assertClipLongEnough } from "./assertClipLongEnough";

describe("assertClipLongEnough", () => {
  it("자리보다 짧은 영상은 거부하고 필요한 길이를 안내한다", () => {
    expect(() => assertClipLongEnough(2.5, 3)).toThrow(
      "3초 이상인 영상을 올려 주세요.",
    );
    expect(() => assertClipLongEnough(3, 3)).not.toThrow();
  });
});
