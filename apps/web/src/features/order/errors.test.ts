// @vitest-environment node
import { describe, expect, it } from "vitest";

import { VideoRequestInvalidError } from "@/features/video/errors";
import { toErrorResponse } from "@/lib/toErrorResponse";

import {
  OrderCreationConflictError,
  OrderForbiddenError,
  OrderNotFoundError,
  TemplatePriceNotSetError,
} from "./errors";

const CASES = [
  [
    new TemplatePriceNotSetError("id-1"),
    500,
    { error: "템플릿 가격이 설정되지 않았습니다." },
  ],
  [
    new OrderCreationConflictError("id-1"),
    409,
    { error: "주문 생성이 진행 중입니다. 잠시 후 다시 시도해주세요." },
  ],
  [new OrderForbiddenError("id-1"), 403, { error: "본인 주문이 아닙니다." }],
  [new OrderNotFoundError("id-1"), 404, { error: "주문을 찾을 수 없습니다." }],
  [
    new VideoRequestInvalidError("id-1"),
    422,
    { error: "영상 요청 검증에 실패했습니다." },
  ],
] as const;

describe("order 에러의 API 응답", () => {
  it.each(CASES)("%o → %i", async (error, status, body) => {
    const response = toErrorResponse(error);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });
});
