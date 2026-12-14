"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSignUp } from "@/features/auth/hooks/useSignUp";
import { buildVerifyEmailPath } from "@/features/auth/lib/buildVerifyEmailPath";
import { sanitizeNextPath } from "@/features/auth/lib/sanitizeNextPath";
import { appendDraftConflictParam } from "@/features/draft/lib/appendDraftConflictParam";

const TERMS_URL = "https://app.notion.com/p/435a7179f8ce81b6b0cbc83b7ee62ec3";
const PRIVACY_POLICY_URL =
  "https://app.notion.com/p/435a7179f8ce814c99fbe8a0c63f2c2d";

type Props = {
  next?: string;
};

export function SignUpForm({ next }: Props) {
  const router = useRouter();
  const signUp = useSignUp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    signUp.mutate(
      { email, password, agreedToTerms },
      {
        onSuccess: (result) => {
          if (result.status === "verification_required") {
            router.push(
              buildVerifyEmailPath({
                email,
                next,
                isPendingResignup: result.pendingResignup,
              }),
            );
            return;
          }

          const path = sanitizeNextPath(next);
          router.push(
            result.draftConflict ? appendDraftConflictParam(path) : path,
          );
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          이메일
        </label>
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          비밀번호
        </label>
        <Input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={agreedToTerms}
            onChange={(event) => setAgreedToTerms(event.target.checked)}
            className="accent-primary size-4"
          />
          <span>
            (필수) 만 14세 이상이며{" "}
            <a
              href={TERMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              이용약관
            </a>
            에 동의합니다
          </span>
        </label>
        <p className="text-muted-foreground text-xs">
          haru는 회원 관리와 서비스 제공을 위해 이메일을 수집하며, 탈퇴 시까지
          보관합니다. 자세한 내용은{" "}
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            개인정보 처리방침
          </a>
          을 확인하세요.
        </p>
      </div>
      {signUp.isError && (
        <p className="text-destructive text-sm font-medium">
          {signUp.error instanceof Error
            ? signUp.error.message
            : "가입에 실패했습니다."}
        </p>
      )}
      <Button type="submit" disabled={!agreedToTerms || signUp.isPending}>
        가입하기
      </Button>
    </form>
  );
}
