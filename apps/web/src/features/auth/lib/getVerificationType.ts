import type { User } from "@supabase/supabase-js";

export type VerificationType = "signup" | "email_change";

// 익명 유저는 가입할 때 updateUser로 이메일을 붙이므로 Supabase가 가입 메일이 아니라 이메일 변경 메일(email_change)을 보낸다.
export function getVerificationType(
  currentUser: User | null,
  email: string,
): VerificationType {
  if (currentUser?.is_anonymous && currentUser.new_email === email) {
    return "email_change";
  }

  return "signup";
}
