// @vitest-environment node
import { expect, it } from "vitest";

import { toErrorResponse } from "@/lib/toErrorResponse";

import { TemplateNotFoundError } from "./errors";

it("없는 템플릿은 404로 응답한다", async () => {
  const response = toErrorResponse(new TemplateNotFoundError("id-1"));

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: "템플릿을 찾을 수 없습니다.",
  });
});
