import { describe, expect, it } from "vitest";

import { findVideoRequestErrors } from "./findVideoRequestErrors";

const TEMPLATE_ELEMENTS = [
  { id: "info_groom", kind: "info", label: "신랑 이름", defaultValue: "민준" },
  {
    id: "caption_1",
    kind: "caption",
    label: "첫 자막",
    defaultValue: "기본 문구",
    maxLength: 5,
  },
  {
    id: "couple_1",
    kind: "photo",
    group: "couple",
    label: "커플 사진",
    defaultValue: "assets/couple.jpg",
    ratio: 1,
  },
];

describe("findVideoRequestErrors", () => {
  it("필수 항목을 모두 채우면 자막이 비어 있어도 통과한다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [{ name: "info_groom", text: "길동" }],
        photoNames: ["couple_1"],
      }),
    ).toEqual([]);
  });

  it("비어 있는 기본정보와 부족한 사진 수를 알려준다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [],
        photoNames: [],
      }),
    ).toEqual([
      "기본정보를 입력해 주세요: 신랑 이름",
      "사진 1장을 더 올려 주세요.",
    ]);
  });

  it("최대 글자 수를 넘은 항목을 알려준다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [
          { name: "info_groom", text: "길동" },
          { name: "caption_1", text: "안녕 하세요" },
        ],
        photoNames: ["couple_1"],
      }),
    ).toEqual(["최대 5자까지 입력할 수 있어요: 첫 자막"]);
  });

  it("입력 항목이 없는 예전 템플릿은 통과시키지 않는다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: [{ type: "text", name: "Title", text: "제목" }],
        texts: [],
        photoNames: [],
      }),
    ).toHaveLength(1);
  });
});
