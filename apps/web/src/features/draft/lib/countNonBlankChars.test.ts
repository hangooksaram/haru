import { describe, expect, it } from "vitest";

import { countNonBlankChars } from "./countNonBlankChars";

describe("countNonBlankChars", () => {
  it("글자 수는 공백을 빼고 센다", () => {
    // 스페이스, 탭, 전각 공백, 제로폭 공백, 한글 채움 문자
    expect(countNonBlankChars(" 안\t녕　하​세ㅤ요 ")).toBe(5);
  });

  it("화면에 보이는 글자 하나를 1자로 센다. 이모지·결합 문자도 1자다", () => {
    // 가족 이모지(ZWJ 결합), 국기, 피부색 이모지, 결합 악센트(e + ́)
    expect(countNonBlankChars("👨‍👩‍👧🇰🇷👍🏻é")).toBe(4);
  });
});
