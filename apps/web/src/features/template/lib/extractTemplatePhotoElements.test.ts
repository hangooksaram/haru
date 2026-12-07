import { describe, expect, it } from "vitest";

import { extractTemplatePhotoElements } from "./extractTemplatePhotoElements";

describe("extractTemplatePhotoElements", () => {
  it("사진 요소의 name, ratio, fit을 배열 순서대로 추출한다", () => {
    const elements = [
      {
        id: "p1",
        type: "image",
        name: "신랑신부",
        ratio: 0.5625,
        fit: "cover",
      },
      { type: "text", name: "자막_01*10", text: "" },
      { id: "p2", type: "image", name: "가족사진", ratio: 1.5, fit: "contain" },
    ];

    expect(extractTemplatePhotoElements(elements)).toEqual([
      { name: "신랑신부", ratio: 0.5625, fit: "cover" },
      { name: "가족사진", ratio: 1.5, fit: "contain" },
    ]);
  });

  it("배열이 아니면 빈 배열을 반환한다", () => {
    expect(extractTemplatePhotoElements(undefined)).toEqual([]);
    expect(extractTemplatePhotoElements(null)).toEqual([]);
  });
});
