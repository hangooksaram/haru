import { describe, expect, it, vi } from "vitest";

import {
  EmailAlreadyRegisteredError,
  EmailSendRateLimitError,
  TermsNotAgreedError,
} from "@/features/auth/errors";

import { signUp } from "./sign-up";

const { getUser, signUpMock, updateUser, signInWithPassword, resend } =
  vi.hoisted(() => ({
    getUser: vi.fn(),
    signUpMock: vi.fn(),
    updateUser: vi.fn(),
    signInWithPassword: vi.fn(),
    resend: vi.fn(),
  }));
const { upsertUserProfile } = vi.hoisted(() => ({
  upsertUserProfile: vi.fn(),
}));
const { userProfileExists } = vi.hoisted(() => ({
  userProfileExists: vi.fn(),
}));
const { mergeAnonymousAccount } = vi.hoisted(() => ({
  mergeAnonymousAccount: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: () => ({
    auth: {
      getUser,
      signUp: signUpMock,
      updateUser,
      signInWithPassword,
      resend,
    },
  }),
}));
vi.mock("@/features/auth/service/upsert-user-profile", () => ({
  upsertUserProfile,
}));
vi.mock("@/features/auth/service/user-profile", () => ({
  userProfileExists,
}));
vi.mock("@/features/auth/service/merge-anonymous-account", () => ({
  mergeAnonymousAccount,
}));

function mockNotAnonymous() {
  getUser.mockResolvedValue({ data: { user: null } });
}

function mockAnonymous(anonUserId: string, newEmail?: string) {
  getUser.mockResolvedValue({
    data: { user: { id: anonUserId, is_anonymous: true, new_email: newEmail } },
  });
}

describe("signUp", () => {
  it("필수 약관에 동의하지 않으면 TermsNotAgreedError를 던지고 가입을 완료하지 않는다", async () => {
    mockNotAnonymous();

    await expect(signUp("a@test.com", "password1!", false)).rejects.toThrow(
      TermsNotAgreedError,
    );
    expect(signUpMock).not.toHaveBeenCalled();
    expect(updateUser).not.toHaveBeenCalled();
    expect(upsertUserProfile).not.toHaveBeenCalled();
  });

  it("비로그인 상태에서 새 이메일로 가입하면 프로필을 만들고 이메일 인증을 요구한다", async () => {
    mockNotAnonymous();
    signUpMock.mockResolvedValue({
      data: {
        user: { id: "user-1", email: "a@test.com", identities: [{}] },
      },
      error: null,
    });
    userProfileExists.mockResolvedValue(false);

    const result = await signUp("a@test.com", "password1!", true);

    expect(upsertUserProfile).toHaveBeenCalledWith("user-1", "a@test.com");
    expect(result).toEqual({
      status: "verification_required",
      isPendingResignup: false,
    });
  });

  it("비로그인 상태에서 이미 인증된 이메일이면 EmailAlreadyRegisteredError를 던진다", async () => {
    mockNotAnonymous();
    // 이메일 인증을 켜면 Supabase는 이미 인증된 이메일에 identities가 빈 가짜 유저를 돌려준다.
    signUpMock.mockResolvedValue({
      data: { user: { id: "fake-1", email: "a@test.com", identities: [] } },
      error: null,
    });

    await expect(signUp("a@test.com", "password1!", true)).rejects.toThrow(
      EmailAlreadyRegisteredError,
    );
  });

  it("인증을 완료하지 않은 이메일로 다시 가입하면 인증 대기 중인 이메일로 알리고 인증을 요구한다", async () => {
    mockNotAnonymous();
    signUpMock.mockResolvedValue({
      data: {
        user: { id: "user-1", email: "a@test.com", identities: [{}] },
      },
      error: null,
    });
    userProfileExists.mockResolvedValue(true);

    const result = await signUp("a@test.com", "password1!", true);

    expect(result).toEqual({
      status: "verification_required",
      isPendingResignup: true,
    });
  });

  it("서버가 발송 한도 초과로 메일 발송을 거부하면 EmailSendRateLimitError를 던진다", async () => {
    mockNotAnonymous();
    signUpMock.mockResolvedValue({
      data: { user: null },
      error: { code: "over_email_send_rate_limit" },
    });

    await expect(signUp("a@test.com", "password1!", true)).rejects.toThrow(
      EmailSendRateLimitError,
    );
  });

  it("익명 유저가 새 이메일로 연결하면 같은 유저 id로 프로필을 갱신하고 이메일 인증을 요구한다", async () => {
    mockAnonymous("anon-1");
    updateUser.mockResolvedValue({
      data: { user: { id: "anon-1", email: undefined } },
      error: null,
    });

    const result = await signUp("new@test.com", "password1!", true);

    expect(upsertUserProfile).toHaveBeenCalledWith("anon-1", undefined);
    expect(mergeAnonymousAccount).not.toHaveBeenCalled();
    expect(result).toEqual({
      status: "verification_required",
      isPendingResignup: false,
    });
  });

  it("익명 유저가 인증을 완료하지 않은 이메일로 다시 가입하면 새 비밀번호를 반영하지 않고 인증 대기 중인 이메일로 알린다", async () => {
    mockAnonymous("anon-1", "new@test.com");
    updateUser.mockResolvedValue({
      data: { user: { id: "anon-1", email: undefined } },
      error: null,
    });

    const result = await signUp("new@test.com", "new-password1!", true);

    expect(updateUser).toHaveBeenLastCalledWith({ email: "new@test.com" });
    expect(result).toEqual({
      status: "verification_required",
      isPendingResignup: true,
    });
  });

  it("익명 유저가 인증 대기 중인 기존 계정 이메일로 가입하면 그 계정의 인증 코드를 다시 보낸다", async () => {
    mockAnonymous("anon-1");
    updateUser.mockResolvedValue({
      data: { user: null },
      error: { code: "email_exists" },
    });
    signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "email_not_confirmed" },
    });
    resend.mockResolvedValue({ error: null });

    const result = await signUp("pending@test.com", "password1!", true);

    expect(resend).toHaveBeenCalledWith({
      type: "signup",
      email: "pending@test.com",
    });
    expect(mergeAnonymousAccount).not.toHaveBeenCalled();
    expect(result).toEqual({
      status: "verification_required",
      isPendingResignup: true,
    });
  });

  it("익명 유저가 이미 가입된 이메일로 연결하고 비밀번호가 맞으면 draft를 이전한다", async () => {
    mockAnonymous("anon-1");
    updateUser.mockResolvedValue({
      data: { user: null },
      error: { code: "email_exists" },
    });
    signInWithPassword.mockResolvedValue({
      data: { user: { id: "real-1" } },
      error: null,
    });
    mergeAnonymousAccount.mockResolvedValue({ hasDraftConflict: false });

    const result = await signUp("existing@test.com", "password1!", true);

    expect(mergeAnonymousAccount).toHaveBeenCalledWith("anon-1", "real-1");
    expect(result).toEqual({ status: "signed_in", hasDraftConflict: false });
  });

  it("익명 유저가 이미 가입된 이메일로 연결했는데 비밀번호가 틀리면 EmailAlreadyRegisteredError를 던지고 draft를 이전하지 않는다", async () => {
    mockAnonymous("anon-1");
    updateUser.mockResolvedValue({
      data: { user: null },
      error: { code: "email_exists" },
    });
    signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials" },
    });

    await expect(
      signUp("existing@test.com", "wrong-password", true),
    ).rejects.toThrow(EmailAlreadyRegisteredError);
    expect(mergeAnonymousAccount).not.toHaveBeenCalled();
  });
});
