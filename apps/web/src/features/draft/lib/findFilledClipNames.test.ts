import { describe, expect, it } from "vitest";

import { findFilledClipNames } from "./findFilledClipNames";

const NOW = new Date("2026-12-31T00:10:00Z");

describe("findFilledClipNames", () => {
  it("자르는 중인 자리는 채운 것으로, 실패한 자리는 채우지 않은 것으로 본다", () => {
    expect(
      findFilledClipNames(
        [
          { name: "clip_1", trimStatus: "ready", updatedAt: NOW },
          { name: "clip_2", trimStatus: "trimming", updatedAt: NOW },
          { name: "clip_3", trimStatus: "failed", updatedAt: NOW },
        ],
        NOW,
      ),
    ).toEqual(["clip_1", "clip_2"]);
  });
});
