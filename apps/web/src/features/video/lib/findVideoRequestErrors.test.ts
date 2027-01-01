import { describe, expect, it } from "vitest";

import { findVideoRequestErrors } from "./findVideoRequestErrors";

import type { ClipTrimStatus } from "@/features/draft/types";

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
  { id: "clip_1", kind: "clip", label: "클립", ratio: 1, duration: 3 },
];
const READY_CLIPS = [{ name: "clip_1", trimStatus: "ready" as const }];

describe("findVideoRequestErrors", () => {
  it("필수 항목을 모두 채우면 자막이 비어 있어도 통과한다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [{ name: "info_groom", text: "길동" }],
        photoNames: ["couple_1"],
        clips: READY_CLIPS,
      }).errors,
    ).toEqual([]);
  });

  it("비어 있는 기본정보와 부족한 사진 수를 알려준다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [],
        photoNames: [],
        clips: READY_CLIPS,
      }).errors,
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
        clips: READY_CLIPS,
      }).errors,
    ).toEqual(["최대 5자까지 입력할 수 있어요: 첫 자막"]);
  });

  it("입력 항목이 없는 예전 템플릿은 통과시키지 않는다", () => {
    expect(
      findVideoRequestErrors({
        templateElements: [{ type: "text", name: "Title", text: "제목" }],
        texts: [],
        photoNames: [],
        clips: READY_CLIPS,
      }).errors,
    ).toHaveLength(1);
  });

  function validateClips(
    clips: { name: string; trimStatus: ClipTrimStatus }[],
  ) {
    return findVideoRequestErrors({
      templateElements: TEMPLATE_ELEMENTS,
      texts: [{ name: "info_groom", text: "길동" }],
      photoNames: ["couple_1"],
      clips,
    });
  }

  it("올리지 않은 클립이 있으면 통과시키지 않는다", () => {
    expect(validateClips([])).toEqual({
      errors: ["클립 1개를 더 올려 주세요."],
      isWaitingForClips: false,
    });
  });

  it("자르기에 실패한 클립이 있으면 통과시키지 않는다", () => {
    expect(validateClips([{ name: "clip_1", trimStatus: "failed" }])).toEqual({
      errors: ["클립 1개를 준비하지 못했어요. 다시 시도해 주세요."],
      isWaitingForClips: false,
    });
  });

  it("자르는 중인 클립이 있으면 통과시키지 않고, 이유가 그것뿐이면 기다리는 중으로 알려준다", () => {
    const trimming = [{ name: "clip_1", trimStatus: "trimming" as const }];

    expect(validateClips(trimming)).toEqual({
      errors: ["클립 1개를 준비하고 있어요."],
      isWaitingForClips: true,
    });
    expect(
      findVideoRequestErrors({
        templateElements: TEMPLATE_ELEMENTS,
        texts: [],
        photoNames: ["couple_1"],
        clips: trimming,
      }).isWaitingForClips,
    ).toBe(false);
  });
});
