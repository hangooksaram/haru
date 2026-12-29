"use client";

import { useMutation } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

export function useCreateOrderFromDraft() {
  return useMutation({
    mutationFn: async (draftId: string) => {
      return requestApiJson<{ id: string }>("/api/orders", {
        method: "POST",
        body: { draftId },
        errorMessage: "주문 생성에 실패했습니다.",
      });
    },
  });
}
