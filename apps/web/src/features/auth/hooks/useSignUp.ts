"use client";

import { useMutation } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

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
      return requestApiJson<SignUpResponse>("/api/auth/sign-up", {
        method: "POST",
        body: input,
        errorMessage: "가입에 실패했습니다.",
        shouldShowServerMessage: true,
      });
    },
  });
}
