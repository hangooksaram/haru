// @vitest-environment node
import { describe, expect, it } from "vitest";

import { AppError } from "./AppError";
import { toErrorResponse } from "./toErrorResponse";

class SampleError extends AppError {
  readonly status = 409;
  readonly publicMessage = "사용자용 문구";
}

class SampleCodeError extends SampleError {
  readonly code = "sample_code";
}

describe("toErrorResponse", () => {
  it("AppError는 정해진 상태 코드와 사용자용 문구로 응답하고, 로그용 message는 내보내지 않는다", async () => {
    const response = toErrorResponse(new SampleError("draft-1"));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "사용자용 문구" });
  });

  it("code가 있는 에러는 code도 함께 내려준다", async () => {
    const response = toErrorResponse(new SampleCodeError());

    expect(await response.json()).toEqual({
      error: "사용자용 문구",
      code: "sample_code",
    });
  });

  it("AppError가 아니면 그대로 다시 던진다", () => {
    const error = new Error("DB 접속 실패");

    expect(() => toErrorResponse(error)).toThrow(error);
  });
});
