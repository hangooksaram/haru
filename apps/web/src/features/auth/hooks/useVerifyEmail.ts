"use client";

import { useMutation } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      token: string;
    }): Promise<{ draftConflict: boolean }> => {
      // 만료(code_expired)면 화면에서 새 코드 받기 버튼을 보여준다. (ApiError의 cause에 담긴 에러 코드로 구분)
      return requestApiJson<{ draftConflict: boolean }>(
        "/api/auth/verify-email",
        {
          method: "POST",
          body: input,
          errorMessage: "이메일 인증에 실패했습니다.",
          shouldShowServerMessage: true,
        },
      );
    },
  });
}
