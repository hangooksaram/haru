"use client";

import { useMutation } from "@tanstack/react-query";

import { ApiError, requestApi } from "@/lib/requestApi";

export function useResendVerificationCode() {
  return useMutation({
    mutationFn: async (input: { email: string }): Promise<void> => {
      try {
        await requestApi("/api/auth/resend-verification-code", {
          method: "POST",
          body: input,
          errorMessage: "인증 코드를 보내지 못했습니다.",
          shouldShowServerMessage: true,
        });
      } catch (error) {
        // 60초 재발송 제한(429)이면 화면에서 발송 없이 코드 입력 화면으로 보내도록 cause에 담는다.
        if (error instanceof ApiError && error.status === 429) {
          throw new Error(error.message, {
            cause: "over_email_send_rate_limit",
          });
        }
        throw error;
      }
    },
  });
}
