import { describe, expect, it } from "vitest";

import { resolveDraftResumeStep } from "@/features/draft/lib/resolveDraftResumeStep";

const TEMPLATE_ELEMENTS = [
  { id: "info_groom", kind: "info" },
  { id: "info_bride", kind: "info" },
  { id: "caption_1", kind: "caption" },
  { id: "couple_1", kind: "photo" },
  { id: "couple_2", kind: "photo" },
  { id: "clip_1", kind: "clip" },
];

const COMPLETE_TEXTS = [
  { name: "info_groom", text: "길동" },
  { name: "info_bride", text: "춘향" },
];

describe("resolveDraftResumeStep", () => {
  it("필수 항목이 모두 채워져 있으면 last_step으로 이동한다", () => {
    expect(
      resolveDraftResumeStep({
        lastStep: "payment",
        templateElements: TEMPLATE_ELEMENTS,
        texts: COMPLETE_TEXTS,
        photoNames: ["couple_1", "couple_2"],
        clipNames: ["clip_1"],
      }),
    ).toBe("payment");
  });

  it("last_step 이전 단계에 기본정보가 비어 있으면 기본정보로 이동한다", () => {
    expect(
      resolveDraftResumeStep({
        lastStep: "subtitle",
        templateElements: TEMPLATE_ELEMENTS,
        texts: [{ name: "info_groom", text: "길동" }],
        photoNames: [],
        clipNames: ["clip_1"],
      }),
    ).toBe("basic_info");
  });

  it("last_step 이전 단계에 사진이 비어 있으면 사진으로 이동한다", () => {
    expect(
      resolveDraftResumeStep({
        lastStep: "payment",
        templateElements: TEMPLATE_ELEMENTS,
        texts: COMPLETE_TEXTS,
        photoNames: ["couple_1"],
        clipNames: ["clip_1"],
      }),
    ).toBe("photos");
  });

  it("last_step 이전 단계에 클립이 비어 있으면 사진·클립 단계로 이동한다", () => {
    expect(
      resolveDraftResumeStep({
        lastStep: "payment",
        templateElements: TEMPLATE_ELEMENTS,
        texts: COMPLETE_TEXTS,
        photoNames: ["couple_1", "couple_2"],
        clipNames: [],
      }),
    ).toBe("photos");
  });

  it("last_step 자신이나 그 뒤 단계의 빈 항목은 보지 않는다", () => {
    expect(
      resolveDraftResumeStep({
        lastStep: "photos",
        templateElements: TEMPLATE_ELEMENTS,
        texts: COMPLETE_TEXTS,
        photoNames: [],
        clipNames: ["clip_1"],
      }),
    ).toBe("photos");
    expect(
      resolveDraftResumeStep({
        lastStep: "basic_info",
        templateElements: TEMPLATE_ELEMENTS,
        texts: [],
        photoNames: [],
        clipNames: ["clip_1"],
      }),
    ).toBe("basic_info");
  });
});
