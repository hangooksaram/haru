import { describe, expect, it } from "vitest";

import { resolveEmptyPhotoLabels } from "./resolveEmptyPhotoLabels";

import type { TemplatePhotoElement } from "@/features/template/types";

function toPhotoElements(ids: string[]): TemplatePhotoElement[] {
  return ids.map((id) => ({
    id,
    kind: "photo",
    group: id.split("_")[0],
    label: id.split("_")[0],
    defaultValue: "",
    ratio: 1,
  }));
}

describe("resolveEmptyPhotoLabels", () => {
  it("모두 채워져 있으면 빈 배열을 반환한다", () => {
    const elements = toPhotoElements(["couple_1", "family_1"]);

    expect(resolveEmptyPhotoLabels(elements, ["couple_1", "family_1"])).toEqual(
      [],
    );
  });

  it("템플릿 순서가 섞여 있어도 화면에 보이는 라벨 순서대로 반환한다", () => {
    const elements = toPhotoElements([
      "intro_1",
      "intro_2",
      "newspaper_1",
      "intro_3",
      "groom_2",
      "couple_1",
      "groom_1",
    ]);

    expect(resolveEmptyPhotoLabels(elements, ["intro_1"])).toEqual([
      "intro_2",
      "intro_3",
      "newspaper_1",
      "groom_1",
      "groom_2",
      "couple_1",
    ]);
  });

  it("targetLabel을 지정하면 그 라벨을 맨 앞에, 같은 라벨의 빈 슬롯을 그다음에 둔다", () => {
    const elements = toPhotoElements([
      "couple_1",
      "intro_1",
      "intro_2",
      "newspaper_1",
      "intro_3",
    ]);

    expect(resolveEmptyPhotoLabels(elements, ["intro_1"], "intro_3")).toEqual([
      "intro_3",
      "intro_2",
      "couple_1",
      "newspaper_1",
    ]);
  });

  it("targetLabel이 이미 채워져 있으면 무시한다", () => {
    const elements = toPhotoElements(["couple_1", "family_1"]);

    expect(resolveEmptyPhotoLabels(elements, ["family_1"], "family_1")).toEqual(
      ["couple_1"],
    );
  });
});
