"use client";

import { useMutation } from "@tanstack/react-query";

import { requestApi } from "@/lib/requestApi";

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      await requestApi("/api/auth/logout", {
        method: "POST",
        errorMessage: "로그아웃에 실패했습니다.",
      });
    },
  });
}
