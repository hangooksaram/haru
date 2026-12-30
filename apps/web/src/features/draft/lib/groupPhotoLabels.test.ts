import { describe, expect, it } from "vitest";

import { groupPhotoLabels } from "./groupPhotoLabels";

import type { TemplatePhotoElement } from "@/features/template/types";

function photo(group: string, number: number): TemplatePhotoElement {
  return {
    id: `${group}_${number}`,
    kind: "photo",
    group,
    label: `${group} 사진`,
    defaultValue: "",
    ratio: 1,
  };
}

describe("groupPhotoLabels", () => {
  it("종류가 같은 사진을 한 라벨로 묶고, 라벨 순서는 처음 등장한 템플릿 순서를 따른다", () => {
    expect(
      groupPhotoLabels([
        photo("couple", 1),
        photo("groom", 1),
        photo("couple", 2),
      ]),
    ).toEqual([
      {
        id: "couple",
        label: "couple 사진",
        slotNames: ["couple_1", "couple_2"],
      },
      { id: "groom", label: "groom 사진", slotNames: ["groom_1"] },
    ]);
  });

  it("같은 라벨의 사진은 번호 순으로 정렬한다", () => {
    const [group] = groupPhotoLabels([
      photo("couple", 10),
      photo("couple", 2),
      photo("couple", 1),
    ]);

    expect(group.slotNames).toEqual(["couple_1", "couple_2", "couple_10"]);
  });
});
