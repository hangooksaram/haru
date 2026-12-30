import { runHyperframes } from "./cli";

import type { TemplateViolation } from "../types";

type Finding = { severity?: string; message?: string; selector?: string };

const CHECK_TIMEOUT_MS = 5 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** check 결과(JSON)에서 오류만 골라낸다. 경고는 등록을 막지 않는다. */
export function findOfficialViolations(output: string): TemplateViolation[] {
  let report: unknown;
  try {
    report = JSON.parse(output);
  } catch {
    report = null;
  }
  if (!isRecord(report)) {
    return [{ reason: "공식 검사 결과를 읽지 못했습니다." }];
  }

  // lint, runtime, layout처럼 findings가 있는 항목을 모두 본다.
  const violations = Object.values(report)
    .flatMap((section) =>
      isRecord(section) && Array.isArray(section.findings)
        ? (section.findings as Finding[])
        : [],
    )
    .filter(({ severity }) => severity === "error")
    .map(({ message, selector }) => ({
      target: selector,
      reason: message ?? "이유를 알 수 없는 오류입니다.",
    }));
  if (violations.length > 0) return violations;

  const samples = isRecord(report.layout) ? report.layout.samples : undefined;
  if (!Array.isArray(samples) || samples.length === 0) {
    return [{ reason: "검사한 장면이 없습니다(0 samples)." }];
  }
  if (report.ok !== true) {
    return [{ reason: "공식 검사를 통과하지 못했습니다." }];
  }
  return [];
}

/** HyperFrames의 check를 실행한다. check는 lint도 함께 실행한다. */
export async function runOfficialCheck(
  templateDir: string,
): Promise<TemplateViolation[]> {
  try {
    return findOfficialViolations(
      await runHyperframes(
        ["check", templateDir, "--json"],
        AbortSignal.timeout(CHECK_TIMEOUT_MS),
      ),
    );
  } catch (error) {
    // 오류가 있는 템플릿이면 명령이 실패로 끝나지만 결과는 그대로 출력된다.
    if (isRecord(error) && typeof error.stdout === "string" && error.stdout) {
      return findOfficialViolations(error.stdout);
    }
    console.error("[템플릿 검사] 공식 검사 실행 실패", error);
    return [
      {
        reason:
          "공식 검사를 실행하지 못했습니다. Chrome과 FFmpeg가 설치되어 있는지 확인해 주세요.",
      },
    ];
  }
}
