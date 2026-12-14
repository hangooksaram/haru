"use client";

import { useMutation } from "@tanstack/react-query";

export function useResendVerificationCode() {
  return useMutation({
    mutationFn: async (input: { email: string }): Promise<void> => {
      const response = await fetch("/api/auth/resend-verification-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        // 60초 재발송 제한(429)이면 화면에서 발송 없이 코드 입력 화면으로 보내도록 cause에 담는다.
        throw new Error(body?.error ?? "인증 코드를 보내지 못했습니다.", {
          cause:
            response.status === 429 ? "over_email_send_rate_limit" : undefined,
        });
      }
    },
  });
}
