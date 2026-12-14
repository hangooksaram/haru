"use client";

import { useMutation } from "@tanstack/react-query";

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      token: string;
    }): Promise<{ draftConflict: boolean }> => {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        // 만료(code_expired)면 화면에서 새 코드 받기 버튼을 보여주도록 에러 코드를 cause에 담는다.
        throw new Error(body?.error ?? "이메일 인증에 실패했습니다.", {
          cause: body?.code,
        });
      }

      return response.json();
    },
  });
}
