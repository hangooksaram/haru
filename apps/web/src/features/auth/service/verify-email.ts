import {
  VerificationCodeExpiredError,
  VerificationCodeMismatchError,
} from "@/features/auth/errors";
import { getVerificationType } from "@/features/auth/lib/getVerificationType";
import { isVerificationCodeExpired } from "@/features/auth/lib/isVerificationCodeExpired";
import { mergeAnonymousAccount } from "@/features/auth/service/merge-anonymous-account";
import { upsertUserProfile } from "@/features/auth/service/upsert-user-profile";
import { findUserIdByEmail } from "@/features/auth/service/user-profile";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";

// 인증 코드를 확인하면 Supabase가 세션을 만들어 바로 로그인된다.
export async function verifyEmail(
  email: string,
  token: string,
): Promise<{ hasDraftConflict: boolean }> {
  const supabase = await createServerClient();

  const { data: currentUser } = await supabase.auth.getUser();
  const type = getVerificationType(currentUser.user, email);
  const anonUserId = currentUser.user?.is_anonymous
    ? currentUser.user.id
    : null;

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type,
  });

  if (error) {
    if (error.code !== "otp_expired") throw error;

    const sentAt =
      type === "email_change"
        ? currentUser.user?.email_change_sent_at
        : await getSignupCodeSentAt(email);

    if (isVerificationCodeExpired(sentAt, new Date())) {
      throw new VerificationCodeExpiredError();
    }
    throw new VerificationCodeMismatchError();
  }

  if (!data.user) throw new Error("이메일 인증에 실패했습니다.");

  await upsertUserProfile(data.user.id, data.user.email);

  // 미인증 계정으로 로그인하려다 인증한 경우, 그동안 익명으로 만든 시안을 계정으로 옮긴다.
  if (anonUserId && anonUserId !== data.user.id) {
    return mergeAnonymousAccount(anonUserId, data.user.id);
  }

  return { hasDraftConflict: false };
}

async function getSignupCodeSentAt(email: string): Promise<string | undefined> {
  const userId = await findUserIdByEmail(email);
  if (!userId) return undefined;

  const { data } =
    await getSupabaseAdminClient().auth.admin.getUserById(userId);
  return data.user?.confirmation_sent_at;
}
