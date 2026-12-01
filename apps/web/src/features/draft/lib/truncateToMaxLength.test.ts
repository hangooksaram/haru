import { describe, expect, it } from "vitest";

import { truncateToMaxLength } from "./truncateToMaxLength";

describe("truncateToMaxLength", () => {
  it("최대 글자 수를 넘는 부분을 잘라낸다", () => {
    expect(truncateToMaxLength("안녕하세요", 3)).toBe("안녕하");
  });

  it("공백은 글자 수에 세지 않는다", () => {
    expect(truncateToMaxLength("안 녕 하세요", 3)).toBe("안 녕 하");
  });

  it("이모지·결합 문자를 중간에서 자르지 않고 1자로 센다", () => {
    expect(truncateToMaxLength("가👨‍👩‍👧나", 2)).toBe("가👨‍👩‍👧");
  });
});
