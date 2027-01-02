import { describe, expect, it } from "vitest";

import { buildClipTrimArgs } from "./buildClipTrimArgs";

const args = buildClipTrimArgs({
  inputPath: "/tmp/input",
  outputPath: "/tmp/output.mp4",
  startTime: 2.5,
  duration: 5,
  ratio: 0.8,
});

function getOption(name: string) {
  return args[args.indexOf(name) + 1];
}

describe("buildClipTrimArgs", () => {
  it("고른 시작 시각부터 템플릿이 정한 길이만큼만 자른다", () => {
    expect(getOption("-ss")).toBe("2.5");
    expect(getOption("-t")).toBe("5");
  });

  it("소리가 없는 H.264 mp4로 만든다", () => {
    expect(args).toContain("-an");
    expect(getOption("-c:v")).toBe("libx264");
    expect(args.at(-1)).toBe("/tmp/output.mp4");
  });

  it("비율이 자리와 다르면 자리 비율에 맞춰 가운데 부분만 남긴다", () => {
    expect(getOption("-vf")).toContain(
      "crop=w='min(iw,ih*0.8)':h='min(ih,iw/0.8)',",
    );
  });
});
