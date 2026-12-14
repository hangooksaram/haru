import { EmailSendRateLimitError } from "@/features/auth/errors";
import { getVerificationType } from "@/features/auth/lib/getVerificationType";
import { createServerClient } from "@/lib/supabase/server";

// 재발송하면 Supabase가 코드를 새로 만들어 이전 코드는 쓸 수 없게 된다. 60초 안에 다시 요청하면 거부한다.
export async function resendVerificationCode(email: string): Promise<void> {
  const supabase = await createServerClient();

  const { data: currentUser } = await supabase.auth.getUser();
  const type = getVerificationType(currentUser.user, email);

  // 익명 유저의 이메일 변경 메일은 같은 이메일로 updateUser를 다시 호출해야 재발송된다.
  const { error } =
    type === "email_change"
      ? await supabase.auth.updateUser({ email })
      : await supabase.auth.resend({ type: "signup", email });

  if (error?.code === "over_email_send_rate_limit") {
    throw new EmailSendRateLimitError();
  }
  if (error) throw error;
}
