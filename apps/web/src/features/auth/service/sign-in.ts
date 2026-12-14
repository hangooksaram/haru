import {
  EmailNotConfirmedError,
  InvalidCredentialsError,
} from "@/features/auth/errors";
import { mergeAnonymousAccount } from "@/features/auth/service/merge-anonymous-account";
import { createServerClient } from "@/lib/supabase/server";

export async function signIn(
  email: string,
  password: string,
): Promise<{ hasDraftConflict: boolean }> {
  const supabase = await createServerClient();

  const { data: currentUser } = await supabase.auth.getUser();
  const anonUserId = currentUser.user?.is_anonymous
    ? currentUser.user.id
    : null;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.code === "invalid_credentials") {
      throw new InvalidCredentialsError();
    }
    // Supabase는 비밀번호가 맞을 때만 이 에러를 준다.
    if (error.code === "email_not_confirmed") {
      throw new EmailNotConfirmedError();
    }
    throw error;
  }

  if (!anonUserId) return { hasDraftConflict: false };

  return mergeAnonymousAccount(anonUserId, data.user.id);
}
