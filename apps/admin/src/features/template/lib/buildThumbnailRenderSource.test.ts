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

  it("{{placeholder}}는 composition 안쪽까지 기본값으로 치환하고(없으면 빈 문자열), 나머지 요소와 원본은 그대로 둔다", () => {
    const source = {
      duration: 10,
      elements: [
        { id: "a", type: "text", text: " {{신랑|오현재}} ♥ {{신부}} " },
        { id: "b", type: "text", text: "고정 문구" },
        { id: "c", type: "image", source: "https://example.com/a.jpg" },
        {
          id: "d",
          type: "composition",
          elements: [{ id: "e", type: "text", text: "{{날짜|2026.12.02}}" }],
        },
      ],
    };

    expect(buildThumbnailRenderSource(source, 1).elements).toEqual([
      { id: "a", type: "text", text: " 오현재 ♥  " },
      { id: "b", type: "text", text: "고정 문구" },
      { id: "c", type: "image", source: "https://example.com/a.jpg" },
      {
        id: "d",
        type: "composition",
        elements: [{ id: "e", type: "text", text: "2026.12.02" }],
      },
    ]);
    expect(source.elements[0].text).toBe(" {{신랑|오현재}} ♥ {{신부}} ");
    expect(source.elements[3].elements?.[0].text).toBe("{{날짜|2026.12.02}}");
  });
});
