import { describe, expect, it } from "vitest";

import { collapseBlankText } from "./collapseBlankText";

describe("collapseBlankText", () => {
  it("연속된 공백(보이지 않는 글자 포함)을 하나로 합친다", () => {
    expect(collapseBlankText("안녕   하세요​ㅤ 반가워요")).toBe(
      "안녕 하세요 반가워요",
    );
  });
});
