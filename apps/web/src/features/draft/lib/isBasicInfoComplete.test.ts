import { describe, expect, it } from "vitest";

import { isBasicInfoComplete } from "./isBasicInfoComplete";

import type { TemplateTextElement } from "@/features/template/types";

const ELEMENTS: TemplateTextElement[] = [
  { id: "info_shop", kind: "info", label: "상호명", defaultValue: "하루" },
  {
    id: "date_open",
    kind: "date",
    label: "여는 날",
    defaultValue: "2026.01.01",
  },
  {
    id: "caption_1",
    kind: "caption",
    label: "첫 자막",
    defaultValue: "첫 장면",
    maxLength: 10,
  },
];

describe("isBasicInfoComplete", () => {
  it("기본정보가 모두 저장돼 있으면 true다", () => {
    expect(
      isBasicInfoComplete(ELEMENTS, [
        { name: "info_shop", text: "철수네" },
        { name: "date_open", text: "2026.12.30" },
      ]),
    ).toBe(true);
  });

  it("기본정보가 하나라도 저장되지 않았으면 false다", () => {
    expect(
      isBasicInfoComplete(ELEMENTS, [{ name: "info_shop", text: "철수네" }]),
    ).toBe(false);
  });

  it("기본정보가 공백뿐이면 비어 있는 것으로 본다", () => {
    expect(
      isBasicInfoComplete(ELEMENTS, [
        { name: "info_shop", text: "철수네" },
        { name: "date_open", text: "  " },
      ]),
    ).toBe(false);
  });

  it("자막이 비어 있어도 기본정보만 채워져 있으면 true다", () => {
    expect(
      isBasicInfoComplete(ELEMENTS, [
        { name: "info_shop", text: "철수네" },
        { name: "date_open", text: "2026.12.30" },
        { name: "caption_1", text: "" },
      ]),
    ).toBe(true);
  });
});
