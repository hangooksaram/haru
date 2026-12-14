import { describe, expect, it, vi } from "vitest";

import { EmailSendRateLimitError } from "@/features/auth/errors";

import { resendVerificationCode } from "./resend-verification-code";

const { getUser, resend } = vi.hoisted(() => ({
  getUser: vi.fn(),
  resend: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: () => ({ auth: { getUser, resend } }),
}));

describe("resendVerificationCode", () => {
  it("60초 안에 다시 재발송을 요청해 서버가 거부하면 EmailSendRateLimitError를 던진다", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    resend.mockResolvedValue({
      error: { code: "over_email_send_rate_limit" },
    });

    await expect(resendVerificationCode("a@test.com")).rejects.toThrow(
      EmailSendRateLimitError,
    );
  });
});
