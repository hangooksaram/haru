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
        throw new Error(body?.error ?? "인증 코드를 보내지 못했습니다.");
      }
    },
  });
}
