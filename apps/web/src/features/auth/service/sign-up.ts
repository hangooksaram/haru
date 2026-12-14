import {
  EmailAlreadyRegisteredError,
  EmailSendRateLimitError,
  TermsNotAgreedError,
} from "@/features/auth/errors";
import { mergeAnonymousAccount } from "@/features/auth/service/merge-anonymous-account";
import { upsertUserProfile } from "@/features/auth/service/upsert-user-profile";
import { userProfileExists } from "@/features/auth/service/user-profile";
import { createServerClient } from "@/lib/supabase/server";

// 이메일 가입은 인증 코드를 입력해야 끝난다(verification_required).
// 익명 유저가 기존 계정 비밀번호로 가입하면 바로 로그인되어 시안만 이전한다(signed_in).
export type SignUpResult =
  | { status: "signed_in"; hasDraftConflict: boolean }
  | { status: "verification_required"; isPendingResignup: boolean };

export async function signUp(
  email: string,
  password: string,
  agreedToTerms: boolean,
): Promise<SignUpResult> {
  if (!agreedToTerms) throw new TermsNotAgreedError();

  const supabase = await createServerClient();

  const { data: currentUser } = await supabase.auth.getUser();

  if (currentUser.user?.is_anonymous) {
    return linkAnonymousAccount(
      supabase,
      currentUser.user.id,
      currentUser.user.new_email === email,
      email,
      password,
    );
  }

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    if (error.code === "over_email_send_rate_limit") {
      throw new EmailSendRateLimitError();
    }
    if (error.code === "user_already_exists") {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }

  if (!data.user) throw new Error("가입에 실패했습니다.");

  // 이메일 인증을 켜면 이미 인증된 이메일은 에러 대신 identities가 빈 가짜 유저로 응답한다.
  if (data.user.identities?.length === 0) {
    throw new EmailAlreadyRegisteredError();
  }

  // 인증 대기 중인 이메일이면 Supabase가 기존 유저를 돌려주고 코드를 다시 보낸다. 프로필이 이미 있는지로 구분한다.
  if (await userProfileExists(data.user.id)) {
    return { status: "verification_required", isPendingResignup: true };
  }

  await upsertUserProfile(data.user.id, data.user.email);
  return { status: "verification_required", isPendingResignup: false };
}

async function linkAnonymousAccount(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  anonUserId: string,
  isPendingEmail: boolean,
  email: string,
  password: string,
): Promise<SignUpResult> {
  // 인증 대기 중인 이메일로 다시 가입하면 처음 비밀번호를 유지하도록 이메일만 다시 보내 코드를 재발송한다.
  const { data, error } = await supabase.auth.updateUser(
    isPendingEmail ? { email } : { email, password },
  );

  if (!error) {
    if (!data.user) throw new Error("계정 연결에 실패했습니다.");
    await upsertUserProfile(data.user.id, data.user.email);
    return {
      status: "verification_required",
      isPendingResignup: isPendingEmail,
    };
  }

  if (error.code === "over_email_send_rate_limit") {
    throw new EmailSendRateLimitError();
  }
  if (error.code !== "email_exists") throw error;

  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({ email, password });

  // 인증 대기 중인 기존 계정이면 그 계정의 가입 코드를 다시 보낸다. 인증하면 그때 시안을 이전한다.
  if (signInError?.code === "email_not_confirmed") {
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    if (resendError?.code === "over_email_send_rate_limit") {
      throw new EmailSendRateLimitError();
    }
    if (resendError) throw resendError;
    return { status: "verification_required", isPendingResignup: true };
  }

  if (signInError || !signInData.user) {
    throw new EmailAlreadyRegisteredError();
  }

  const { hasDraftConflict } = await mergeAnonymousAccount(
    anonUserId,
    signInData.user.id,
  );
  return { status: "signed_in", hasDraftConflict };
}
