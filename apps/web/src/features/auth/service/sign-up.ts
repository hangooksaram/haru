import { EmailAlreadyRegisteredError } from "@/features/auth/errors";
import { mergeAnonymousAccount } from "@/features/auth/service/merge-anonymous-account";
import { upsertUserProfile } from "@/features/auth/service/upsert-user-profile";
import { createServerClient } from "@/lib/supabase/server";

export async function signUp(
  email: string,
  password: string,
): Promise<{ hasDraftConflict: boolean }> {
  const supabase = await createServerClient();

  const { data: currentUser } = await supabase.auth.getUser();
  const anonUserId = currentUser.user?.is_anonymous
    ? currentUser.user.id
    : null;

  if (anonUserId) {
    return linkAnonymousAccount(supabase, anonUserId, email, password);
  }

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    if (error.code === "user_already_exists") {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }

  if (!data.user) throw new Error("가입에 실패했습니다.");

  await upsertUserProfile(data.user.id, data.user.email);
  return { hasDraftConflict: false };
}

async function linkAnonymousAccount(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  anonUserId: string,
  email: string,
  password: string,
): Promise<{ hasDraftConflict: boolean }> {
  const { data, error } = await supabase.auth.updateUser({
    email,
    password,
  });

  if (!error) {
    if (!data.user) throw new Error("계정 연결에 실패했습니다.");
    await upsertUserProfile(data.user.id, data.user.email);
    return { hasDraftConflict: false };
  }

  if (error.code !== "email_exists") throw error;

  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({ email, password });

  if (signInError || !signInData.user) {
    throw new EmailAlreadyRegisteredError();
  }

  return mergeAnonymousAccount(anonUserId, signInData.user.id);
}
