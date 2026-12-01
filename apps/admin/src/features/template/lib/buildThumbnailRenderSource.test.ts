import { describe, expect, it } from "vitest";

import { buildThumbnailRenderSource } from "./buildThumbnailRenderSource";

describe("buildThumbnailRenderSource", () => {
  it("템플릿의 snapshot_time 시점 프레임을 이미지(jpg)로 렌더하도록 바꾼다", () => {
    const source = { output_format: "mp4", duration: 10, elements: [] };

    expect(buildThumbnailRenderSource(source, 4.5)).toEqual({
      output_format: "jpg",
      duration: 10,
      elements: [],
      snapshot_time: 4.5,
    });
  });

  it("snapshot_time이 duration을 넘으면 duration 안으로 제한하고, 원본 값은 그대로 둔다", () => {
    const source = { duration: 10, snapshot_time: 12 };

    expect(buildThumbnailRenderSource(source, 12).snapshot_time).toBe(10);
    expect(source.snapshot_time).toBe(12);
  });
});
