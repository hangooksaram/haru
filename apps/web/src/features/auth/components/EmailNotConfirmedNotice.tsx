"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useResendVerificationCode } from "@/features/auth/hooks/useResendVerificationCode";
import { buildVerifyEmailPath } from "@/features/auth/lib/buildVerifyEmailPath";

type Props = {
  email: string;
  next?: string;
};

export function EmailNotConfirmedNotice({ email, next }: Props) {
  const router = useRouter();
  const resend = useResendVerificationCode();

  function goToVerifyEmail() {
    router.push(buildVerifyEmailPath({ email, next }));
  }

  function handleRequestCode() {
    resend.mutate(
      { email },
      {
        onSuccess: goToVerifyEmail,
        // 60초 제한에 걸렸다면 직전에 보낸 코드가 아직 유효하므로 발송 없이 코드 입력 화면으로 보낸다.
        onError: (error) => {
          if (error.cause === "over_email_send_rate_limit") goToVerifyEmail();
        },
      },
    );
  }

  return (
    <div
      role="alert"
      className="bg-muted flex flex-col gap-2.5 rounded-xl px-4 py-3"
    >
      <p className="text-sm font-semibold">
        이메일 인증이 아직 끝나지 않았어요
      </p>
      <p className="text-muted-foreground text-sm">
        인증을 마쳐야 로그인할 수 있어요. 새 인증 코드를 받아 입력해 주세요.
      </p>
      {resend.isError &&
        resend.error.cause !== "over_email_send_rate_limit" && (
          <p className="text-destructive text-sm font-medium">
            {resend.error.message}
          </p>
        )}
      <Button
        type="button"
        size="sm"
        onClick={handleRequestCode}
        disabled={resend.isPending}
        className="self-start"
      >
        인증 코드 받기
      </Button>
    </div>
  );
}
