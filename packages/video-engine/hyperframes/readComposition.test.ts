import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { readAspectRatio, readTiming } from "./readComposition";

function root(attributes: string) {
  return parseHTML(
    `<!doctype html><html><body><div data-composition-id="main" ${attributes}></div></body></html>`,
  ).document;
}

describe("화면 비율", () => {
  it.each([
    [1920, 1080, "16:9"],
    [1080, 1920, "9:16"],
    [1080, 1080, "1:1"],
  ])("%d×%d은 %s로 읽는다", (width, height, ratio) => {
    const document = root(`data-width="${width}" data-height="${height}"`);
    expect(readAspectRatio(document)).toBe(ratio);
  });

  it("16:9, 9:16, 1:1이 아니면 거부한다", () => {
    const document = root('data-width="1080" data-height="1350"');
    expect(readAspectRatio(document)).toHaveProperty("reason");
  });
});

describe("영상 길이와 썸네일 시점", () => {
  it("최상위 요소에서 읽는다", () => {
    expect(
      readTiming(root('data-duration="90" data-snapshot-time="3"')),
    ).toEqual({ duration: 90, snapshotTime: 3, violations: [] });
  });

  it("없으면 거부한다", () => {
    expect(readTiming(root("")).violations).toHaveLength(2);
    expect(readTiming(root('data-duration="90"')).violations).toHaveLength(1);
  });

  it("썸네일 시점이 영상 길이를 넘으면 거부한다", () => {
    const document = root('data-duration="10" data-snapshot-time="11"');
    expect(readTiming(document).violations).toHaveLength(1);
  });
});
