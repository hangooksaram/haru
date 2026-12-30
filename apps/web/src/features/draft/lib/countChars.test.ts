import { describe, expect, it } from "vitest";

import { countChars } from "./countChars";

describe("countChars", () => {
  it("글자 수는 공백을 포함해 센다", () => {
    expect(countChars(" 안 녕 ")).toBe(5);
  });

  it("화면에 보이는 글자 하나를 1자로 센다. 이모지·결합 문자도 1자다", () => {
    // 가족 이모지(ZWJ 결합), 국기, 피부색 이모지, 결합 악센트(e + ́)
    expect(countChars("👨‍👩‍👧🇰🇷👍🏻é")).toBe(4);
  });
});
