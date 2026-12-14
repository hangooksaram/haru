"use client";

import { useMutation } from "@tanstack/react-query";

export function useLogin() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
    }): Promise<{ draftConflict: boolean }> => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        // 미인증 계정은 화면에서 안내를 따로 보여주도록 에러 코드를 cause에 담는다.
        throw new Error(body?.error ?? "로그인에 실패했습니다.", {
          cause: body?.code,
        });
      }

      return response.json();
    },
  });
}
