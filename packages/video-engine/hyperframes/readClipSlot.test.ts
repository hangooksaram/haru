import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { readInputFields } from "./readInputFields";

const CLIP = {
  id: "clip_1",
  type: "string",
  label: "프러포즈 영상",
  default: "assets/sample.mp4",
  ratio: 1.5,
};
const VIDEO =
  '<video data-var-src="clip_1" data-start="2" data-duration="5" muted></video>';

function read(body: string, variable: object = CLIP) {
  const { document } = parseHTML(
    `<!doctype html><html><body><main data-composition-id="main" data-start="0" data-duration="10">${body}</main></body></html>`,
  );
  document.documentElement.setAttribute(
    "data-composition-variables",
    JSON.stringify([variable]),
  );
  return readInputFields(document);
}

describe("클립 자리", () => {
  it("비율과 길이(초)를 저장한다", () => {
    expect(read(`<div class="frame">${VIDEO}</div>`)).toEqual({
      violations: [],
      inputFields: [
        {
          id: "clip_1",
          kind: "clip",
          label: "프러포즈 영상",
          defaultValue: "assets/sample.mp4",
          ratio: 1.5,
          duration: 5,
        },
      ],
    });
  });

  it("비율이나 길이를 구하지 못하면 거부한다", () => {
    expect(read(VIDEO, { ...CLIP, ratio: undefined }).violations).toHaveLength(
      1,
    );
    expect(
      read(VIDEO.replace('data-duration="5"', "")).violations,
    ).toHaveLength(1);
    expect(
      read(VIDEO + VIDEO.replace('data-duration="5"', 'data-duration="3"'))
        .violations,
    ).toHaveLength(1);
  });

  it("data-start가 있는 장면 안에 있으면 거부한다", () => {
    const scene = `<section data-start="1" data-duration="8">${VIDEO}</section>`;
    expect(read(scene).violations).toEqual([
      { target: "clip_1", reason: expect.stringContaining("장면 안에") },
    ]);
  });

  it("muted가 없거나 <video>가 아닌 요소에 연결하면 거부한다", () => {
    expect(read(VIDEO.replace(" muted", "")).violations).toHaveLength(1);
    expect(read('<img data-var-src="clip_1">').violations).toHaveLength(1);
  });

  it("id가 clip_번호 형식이 아니거나 사진으로 선언하면 거부한다", () => {
    const renamed = VIDEO.replace("clip_1", "clip_a");
    expect(read(renamed, { ...CLIP, id: "clip_a" }).violations).toHaveLength(1);
    expect(
      read(VIDEO, { ...CLIP, type: "image" }).violations.length,
    ).toBeGreaterThan(0);
  });
});
