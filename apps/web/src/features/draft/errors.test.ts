// @vitest-environment node
import { describe, expect, it } from "vitest";

import { toErrorResponse } from "@/lib/toErrorResponse";

import {
  DraftForbiddenError,
  DraftNotEditableError,
  DraftNotFoundError,
  DraftPhotoNotFoundError,
  DraftRestoreConflictError,
  InvalidDraftTextError,
  InvalidPhotoFileError,
  InvalidPhotoSwapError,
  TemplateNotFoundError,
} from "./errors";

const CASES = [
  [
    new TemplateNotFoundError("id-1"),
    404,
    { error: "템플릿을 찾을 수 없습니다." },
  ],
  [new DraftNotFoundError("id-1"), 404, { error: "시안을 찾을 수 없습니다." }],
  [new DraftForbiddenError("id-1"), 404, { error: "시안을 찾을 수 없습니다." }],
  [
    new DraftNotEditableError("id-1"),
    409,
    { error: "더 이상 수정할 수 없는 시안입니다." },
  ],
  [
    new DraftRestoreConflictError("id-1"),
    409,
    { error: "복구할 수 없는 시안입니다." },
  ],
  [
    new DraftPhotoNotFoundError("id-1"),
    404,
    { error: "사진을 찾을 수 없습니다." },
  ],
  [new InvalidPhotoFileError("사용자용 문구"), 400, { error: "사용자용 문구" }],
  [new InvalidPhotoSwapError("사용자용 문구"), 400, { error: "사용자용 문구" }],
  [new InvalidDraftTextError("사용자용 문구"), 400, { error: "사용자용 문구" }],
] as const;

describe("draft 에러의 API 응답", () => {
  it.each(CASES)("%o → %i", async (error, status, body) => {
    const response = toErrorResponse(error);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });
});
