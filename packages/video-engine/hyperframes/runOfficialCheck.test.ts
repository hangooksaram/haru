import { describe, expect, it } from "vitest";

import { findOfficialViolations } from "./runOfficialCheck";

function report(overrides: object) {
  return JSON.stringify({
    ok: true,
    lint: { findings: [] },
    layout: { findings: [], samples: [1, 2] },
    ...overrides,
  });
}

describe("공식 검사", () => {
  it("오류가 없으면 통과하고 경고는 막지 않는다", () => {
    const lint = { findings: [{ severity: "warning", message: "경고" }] };
    expect(findOfficialViolations(report({ lint }))).toEqual([]);
  });

  it("lint나 check에 오류가 있으면 이유를 모두 돌려준다", () => {
    const error = (message: string) => ({
      findings: [{ severity: "error", message, selector: "#main" }],
    });
    expect(
      findOfficialViolations(
        report({ ok: false, lint: error("가"), runtime: error("나") }),
      ),
    ).toEqual([
      { target: "#main", reason: "가" },
      { target: "#main", reason: "나" },
    ]);
  });

  it("검사한 장면이 없으면 통과가 아니다", () => {
    const layout = { findings: [], samples: [] };
    expect(findOfficialViolations(report({ layout }))).toHaveLength(1);
  });
});
