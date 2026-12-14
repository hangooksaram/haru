"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useResendCountdown } from "@/features/auth/hooks/useResendCountdown";
import { useResendVerificationCode } from "@/features/auth/hooks/useResendVerificationCode";
import { useVerifyEmail } from "@/features/auth/hooks/useVerifyEmail";
import { sanitizeNextPath } from "@/features/auth/lib/sanitizeNextPath";
import { appendDraftConflictParam } from "@/features/draft/lib/appendDraftConflictParam";

const CODE_LENGTH = 6;

type Props = {
  email: string;
  next?: string;
  isPendingResignup: boolean;
};

export function VerifyEmailForm({ email, next, isPendingResignup }: Props) {
  const router = useRouter();
  const verify = useVerifyEmail();
  const resend = useResendVerificationCode();
  const countdown = useResendCountdown();
  const [code, setCode] = useState("");

  const isCodeExpired = verify.error?.cause === "code_expired";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    verify.mutate(
      { email, token: code },
      {
        onSuccess: ({ draftConflict }) => {
          const path = sanitizeNextPath(next);
          router.push(draftConflict ? appendDraftConflictParam(path) : path);
        },
      },
    );
  }

  function handleResend() {
    resend.mutate(
      { email },
      {
        onSuccess: () => {
          toast.success("새 코드를 보냈어요");
          setCode("");
          verify.reset();
          countdown.restart();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {isPendingResignup && (
        <div
          role="status"
          className="bg-muted flex flex-col gap-1 rounded-xl px-4 py-3"
        >
          <p className="text-sm font-semibold">
            이미 가입을 진행 중인 이메일이에요
          </p>
          <p className="text-muted-foreground text-sm">
            인증 코드를 다시 보냈어요. 이전에 받은 코드는 더 이상 쓸 수 없어요.
          </p>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-bold">이메일을 인증해 주세요</h1>
        <p className="text-muted-foreground text-sm">
          아래 주소로 보낸 6자리 코드를 입력하면 가입이 끝나요. 코드는 1시간
          동안 유효해요.
        </p>
      </div>
      <div className="bg-muted flex items-center justify-between gap-2 rounded-xl px-4 py-3">
        <span className="truncate text-sm font-medium">{email}</span>
        <Link
          href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-muted-foreground shrink-0 text-sm underline-offset-4 hover:underline"
        >
          다른 이메일로 가입
        </Link>
      </div>
      <InputOTP
        maxLength={CODE_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        autoComplete="one-time-code"
        value={code}
        onChange={setCode}
        aria-label="인증 코드"
        containerClassName="w-full"
      >
        <InputOTPGroup className="grid w-full grid-cols-6 gap-2">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <InputOTPSlot
              key={index}
              index={index}
              aria-invalid={verify.isError}
              className="h-12 w-full rounded-xl border text-lg font-semibold first:rounded-xl last:rounded-xl"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {verify.isError && (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-destructive text-sm font-medium">
            {verify.error.message}
          </p>
          {isCodeExpired && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResend}
              disabled={resend.isPending}
            >
              새 코드 받기
            </Button>
          )}
        </div>
      )}
      <Button
        type="submit"
        disabled={code.length !== CODE_LENGTH || verify.isPending}
        className="h-12 w-full rounded-xl text-base font-semibold"
      >
        인증하고 시작하기
      </Button>
      <div className="flex flex-col items-center gap-1 text-sm">
        <p className="text-muted-foreground">
          메일이 오지 않았나요?{" "}
          <ResendAction
            remainingSeconds={countdown.remainingSeconds}
            isPending={resend.isPending}
            onResend={handleResend}
          />
        </p>
        <p className="text-muted-foreground text-xs">스팸함도 확인해 주세요</p>
        {resend.isError && (
          <p role="alert" className="text-destructive text-sm font-medium">
            {resend.error.message}
          </p>
        )}
      </div>
    </form>
  );
}

type ResendActionProps = {
  remainingSeconds: number;
  isPending: boolean;
  onResend: () => void;
};

function ResendAction({
  remainingSeconds,
  isPending,
  onResend,
}: ResendActionProps) {
  if (remainingSeconds > 0) {
    return <span>재발송 {formatCountdown(remainingSeconds)}</span>;
  }

  return (
    <button
      type="button"
      onClick={onResend}
      disabled={isPending}
      className="text-foreground font-semibold underline-offset-4 hover:underline disabled:opacity-50"
    >
      인증 코드 다시 보내기
    </button>
  );
}

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
