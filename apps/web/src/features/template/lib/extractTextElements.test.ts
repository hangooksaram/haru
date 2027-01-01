import { describe, expect, it } from "vitest";

import { extractTextElements } from "./extractTextElements";

function caption(number: number) {
  return {
    id: `caption_${number}`,
    kind: "caption",
    label: `자막 ${number}`,
    defaultValue: "기본 문구",
    maxLength: 10,
  };
}

describe("extractTextElements", () => {
  it("자막은 번호 오름차순으로 정렬하고, 기본정보는 원래 순서를 유지한다", () => {
    const elements = [
      caption(10),
      { id: "date_wedding", kind: "date", label: "날짜", defaultValue: "" },
      caption(2),
      { id: "info_groom", kind: "info", label: "신랑", defaultValue: "" },
      {
        id: "couple_1",
        kind: "photo",
        label: "커플 사진",
        defaultValue: "",
        group: "couple",
        ratio: 1,
      },
      {
        id: "clip_1",
        kind: "clip",
        label: "프러포즈 영상",
        defaultValue: "",
        ratio: 1.5,
        duration: 5,
      },
    ];

    expect(extractTextElements(elements).map((element) => element.id)).toEqual([
      "date_wedding",
      "info_groom",
      "caption_2",
      "caption_10",
    ]);
  });
});
