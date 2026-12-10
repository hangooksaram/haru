import { describe, expect, it } from "vitest";

import { computeAutoCrop } from "./computeAutoCrop";

describe("computeAutoCrop", () => {
  it("사진이 요소보다 넓으면 높이를 다 쓰고 가로 가운데를 ratio로 자른다", () => {
    // 16:9 사진을 1:1 요소에 맞춘다.
    const crop = computeAutoCrop(16 / 9, 1);

    expect(crop.y).toBe(0);
    expect(crop.height).toBe(1);
    expect(crop.width).toBeCloseTo(9 / 16);
    expect(crop.x).toBeCloseTo((1 - 9 / 16) / 2);
  });

  it("사진이 요소보다 길면 너비를 다 쓰고 세로 가운데를 ratio로 자른다", () => {
    // 3:4 사진을 16:9 요소에 맞춘다.
    const crop = computeAutoCrop(3 / 4, 16 / 9);

    expect(crop.x).toBe(0);
    expect(crop.width).toBe(1);
    expect(crop.height).toBeCloseTo(27 / 64);
    expect(crop.y).toBeCloseTo((1 - 27 / 64) / 2);
  });

  it("사진과 요소의 비율이 같으면 사진 전체를 쓴다", () => {
    expect(computeAutoCrop(9 / 16, 9 / 16)).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  });
});
