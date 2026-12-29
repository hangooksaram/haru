"use client";

import { useMutation } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

export function useLogin() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
    }): Promise<{ draftConflict: boolean }> => {
      // 미인증 계정은 화면에서 안내를 따로 보여준다. (ApiError의 cause에 담긴 에러 코드로 구분)
      return requestApiJson<{ draftConflict: boolean }>("/api/auth/login", {
        method: "POST",
        body: input,
        errorMessage: "로그인에 실패했습니다.",
        shouldShowServerMessage: true,
      });
    },
  });
}
