"use client";

import { useMutation } from "@tanstack/react-query";

type SignUpResponse =
  | { status: "signed_in"; draftConflict: boolean }
  | { status: "verification_required"; pendingResignup: boolean };

export function useSignUp() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
      agreedToTerms: boolean;
    }): Promise<SignUpResponse> => {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "가입에 실패했습니다.");
      }

      return response.json();
    },
  });
}
