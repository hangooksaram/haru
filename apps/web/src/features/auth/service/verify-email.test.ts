import { describe, expect, it, vi } from "vitest";

import {
  VerificationCodeExpiredError,
  VerificationCodeMismatchError,
} from "@/features/auth/errors";

import { verifyEmail } from "./verify-email";

const { getUser, verifyOtp } = vi.hoisted(() => ({
  getUser: vi.fn(),
  verifyOtp: vi.fn(),
}));
const { getUserById } = vi.hoisted(() => ({ getUserById: vi.fn() }));
const { findUserIdByEmail } = vi.hoisted(() => ({
  findUserIdByEmail: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: () => ({ auth: { getUser, verifyOtp } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: () => ({ auth: { admin: { getUserById } } }),
}));
vi.mock("@/features/auth/service/user-profile", () => ({
  findUserIdByEmail,
}));
vi.mock("@/features/auth/service/upsert-user-profile", () => ({
  upsertUserProfile: vi.fn(),
}));
vi.mock("@/features/auth/service/merge-anonymous-account", () => ({
  mergeAnonymousAccount: vi.fn(),
}));

function mockCodeSentMinutesAgo(minutes: number) {
  findUserIdByEmail.mockResolvedValue("user-1");
  getUserById.mockResolvedValue({
    data: {
      user: {
        confirmation_sent_at: new Date(
          Date.now() - minutes * 60 * 1000,
        ).toISOString(),
      },
    },
  });
}

describe("verifyEmail", () => {
  it("틀린 코드를 입력하면 VerificationCodeMismatchError를 던진다", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    verifyOtp.mockResolvedValue({
      data: { user: null },
      error: { code: "otp_expired" },
    });
    mockCodeSentMinutesAgo(5);

    await expect(verifyEmail("a@test.com", "000000")).rejects.toThrow(
      VerificationCodeMismatchError,
    );
  });

  it("만료된 코드를 입력하면 VerificationCodeExpiredError를 던진다", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    verifyOtp.mockResolvedValue({
      data: { user: null },
      error: { code: "otp_expired" },
    });
    mockCodeSentMinutesAgo(61);

    await expect(verifyEmail("a@test.com", "123456")).rejects.toThrow(
      VerificationCodeExpiredError,
    );
  });
});
