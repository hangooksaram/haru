import { describe, expect, it } from "vitest";

import { groupDeclaredFields } from "./groupDeclaredFields";

import type { DeclaredField } from "@haru/video-engine/types";

function field(index: number, id: string, group: string | null = null) {
  return { index, id, group } as DeclaredField;
}

describe("고칠 항목 묶기", () => {
  it("같은 종류의 사진은 한 줄로, 나머지는 id마다 한 줄로 묶는다", () => {
    const rows = groupDeclaredFields(
      [
        field(0, "info_name"),
        field(1, "dating_1", "dating"),
        field(2, "caption_1"),
        field(3, "dating_2", "dating"),
      ],
      [],
    );
    expect(rows.map(({ title, fields }) => [title, fields.length])).toEqual([
      ["info_name", 1],
      ["dating", 2],
      ["caption_1", 1],
    ]);
  });

  it("종류나 id에 해당하는 위반을 그 줄에 모은다", () => {
    const [row] = groupDeclaredFields(
      [field(0, "dating_1", "dating"), field(1, "dating_2", "dating")],
      [
        { target: "dating", reason: "label이 다름" },
        { target: "dating_2", reason: "ratio 없음" },
        { target: "caption_1", reason: "다른 항목" },
        { reason: "대상 없음" },
      ],
    );
    expect(row?.reasons).toEqual(["label이 다름", "dating_2: ratio 없음"]);
  });
});
