// @vitest-environment node
import { describe, expect, it } from "vitest";

import { toErrorResponse } from "@/lib/toErrorResponse";

import {
  EmailAlreadyRegisteredError,
  EmailNotConfirmedError,
  EmailSendRateLimitError,
  InvalidCredentialsError,
  TermsNotAgreedError,
  VerificationCodeExpiredError,
  VerificationCodeMismatchError,
} from "./errors";

const CASES = [
  [
    new EmailAlreadyRegisteredError("id-1"),
    409,
    { error: "이미 가입된 이메일입니다." },
  ],
  [
    new InvalidCredentialsError("id-1"),
    401,
    { error: "이메일 또는 비밀번호가 올바르지 않습니다." },
  ],
  [
    new TermsNotAgreedError("id-1"),
    400,
    { error: "이용약관에 동의해야 가입할 수 있습니다." },
  ],
  [
    new EmailSendRateLimitError("id-1"),
    429,
    {
      error:
        "요청이 많아 잠시 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.",
    },
  ],
  [
    new EmailNotConfirmedError("id-1"),
    403,
    {
      error: "이메일 인증이 아직 끝나지 않았어요.",
      code: "email_not_confirmed",
    },
  ],
  [
    new VerificationCodeMismatchError("id-1"),
    400,
    {
      error: "코드가 일치하지 않아요. 메일의 코드를 다시 확인해 주세요.",
      code: "code_mismatch",
    },
  ],
  [
    new VerificationCodeExpiredError("id-1"),
    400,
    {
      error: "인증 코드가 만료됐어요. 새 코드를 받아 주세요.",
      code: "code_expired",
    },
  ],
] as const;

describe("auth 에러의 API 응답", () => {
  it.each(CASES)("%o → %i", async (error, status, body) => {
    const response = toErrorResponse(error);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });
});
