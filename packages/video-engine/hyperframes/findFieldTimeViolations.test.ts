import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { findFieldTimeViolations } from "./findFieldTimeViolations";

const DURATION = 36;

function violationsOf(time?: unknown, sceneAttributes = "", id = "caption_1") {
  const { document } = parseHTML(
    `<!doctype html><html><body><main data-composition-id="main" data-start="0" data-duration="${DURATION}">
      <section ${sceneAttributes}><p data-var-text="${id}"></p></section>
    </main></body></html>`,
  );
  document.documentElement.setAttribute(
    "data-composition-variables",
    JSON.stringify([{ id, type: "string", time }]),
  );
  return findFieldTimeViolations(document, DURATION);
}

describe("입력 항목의 등장 시점", () => {
  it("장면 안에 있거나 선언에 time이 있으면 통과한다", () => {
    expect(violationsOf(undefined, 'data-start="4" data-duration="2"')).toEqual(
      [],
    );
    expect(violationsOf(0)).toEqual([]);
    expect(violationsOf(9.8)).toEqual([]);
  });

  it("시점을 알 수 없으면 거부한다", () => {
    expect(violationsOf()).toEqual([
      {
        target: "caption_1",
        reason: expect.stringContaining("등장 시점을 알 수 없습니다"),
      },
    ]);
  });

  it("기본정보와 날짜는 시점을 알 수 없어도 통과한다", () => {
    expect(violationsOf(undefined, "", "info_groom-name")).toEqual([]);
    expect(violationsOf(undefined, "", "date_wedding")).toEqual([]);
  });

  it("time이 숫자가 아니거나 영상 길이를 벗어나면 거부한다", () => {
    expect(violationsOf("9.8")).toHaveLength(1);
    expect(violationsOf(-1)).toHaveLength(1);
    expect(violationsOf(DURATION)).toHaveLength(1);
  });
});
