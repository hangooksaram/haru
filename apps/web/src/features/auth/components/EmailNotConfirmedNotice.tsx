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

  function handleRequestCode() {
    resend.mutate(
      { email },
      { onSuccess: () => router.push(buildVerifyEmailPath({ email, next })) },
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
      {resend.isError && (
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
