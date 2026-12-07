import { describe, expect, it } from "vitest";

import { groupPhotoLabels } from "./groupPhotoLabels";

function photo(name: string, group: string) {
  return { name, group };
}

describe("groupPhotoLabels", () => {
  it("같은 group의 사진을 한 라벨로 묶고, 저장된 순서를 유지한다", () => {
    const elements = [
      photo("신랑신부", "신랑신부"),
      photo("아기돌사진_01", "아기돌사진"),
      photo("아기돌사진_02", "아기돌사진"),
      photo("가족사진", "가족사진"),
    ];

    expect(groupPhotoLabels(elements)).toEqual([
      { label: "신랑신부", slots: [elements[0]] },
      { label: "아기돌사진", slots: [elements[1], elements[2]] },
      { label: "가족사진", slots: [elements[3]] },
    ]);
  });
});
