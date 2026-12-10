import { describe, expect, it } from "vitest";

import { computeAutoCrop } from "./computeAutoCrop";
import { computeSwapAutoCrop } from "./computeSwapAutoCrop";

describe("computeSwapAutoCrop", () => {
  it("맞바꾼 사진을 옮겨간 슬롯의 ratio로 다시 자동 크롭한다", () => {
    // 4:3 사진이 1:1 슬롯에서 9:16 슬롯으로 옮겨간다.
    const cropInSquare = computeAutoCrop(4 / 3, 1);

    const crop = computeSwapAutoCrop(cropInSquare, 1, 9 / 16);
    const expected = computeAutoCrop(4 / 3, 9 / 16);

    expect(crop.x).toBeCloseTo(expected.x);
    expect(crop.y).toBeCloseTo(expected.y);
    expect(crop.width).toBeCloseTo(expected.width);
    expect(crop.height).toBeCloseTo(expected.height);
  });

  it("두 슬롯의 ratio가 같아도 조정한 크롭 대신 다시 자동 크롭한다", () => {
    // 4:3 사진을 1:1로 확대·이동해 조정한 크롭
    const adjusted = { x: 0.1, y: 0.2, width: 0.375, height: 0.5 };

    const crop = computeSwapAutoCrop(adjusted, 1, 1);
    const expected = computeAutoCrop(4 / 3, 1);

    expect(crop.x).toBeCloseTo(expected.x);
    expect(crop.y).toBeCloseTo(expected.y);
    expect(crop.width).toBeCloseTo(expected.width);
    expect(crop.height).toBeCloseTo(expected.height);
  });
});
