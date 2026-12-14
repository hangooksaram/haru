import { describe, expect, it } from "vitest";

import { isVerificationCodeExpired } from "./isVerificationCodeExpired";

describe("isVerificationCodeExpired", () => {
  const now = new Date("2026-12-14T12:00:00Z");

  it("발송 후 1시간이 지난 인증 코드는 만료로 본다", () => {
    expect(isVerificationCodeExpired("2026-12-14T10:59:59Z", now)).toBe(true);
  });

  it("발송 후 1시간이 지나지 않은 인증 코드는 만료로 보지 않는다", () => {
    expect(isVerificationCodeExpired("2026-12-14T11:00:00Z", now)).toBe(false);
  });
});
