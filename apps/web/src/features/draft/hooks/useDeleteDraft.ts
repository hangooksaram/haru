"use client";

import { useMutation } from "@tanstack/react-query";

import { ApiError, requestApi } from "@/lib/requestApi";

export function useDeleteDraft() {
  return useMutation({
    mutationFn: async (draftId: string): Promise<void> => {
      try {
        await requestApi(`/api/drafts/${draftId}`, {
          method: "DELETE",
          errorMessage: "시안을 삭제하지 못했습니다.",
        });
      } catch (error) {
        // 이미 지워진 시안이면 삭제된 것으로 본다.
        if (error instanceof ApiError && error.status === 404) return;
        throw error;
      }
    },
  });
}
