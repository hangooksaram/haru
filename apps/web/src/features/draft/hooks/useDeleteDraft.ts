"use client";

import { useMutation } from "@tanstack/react-query";

import { DraftForbiddenError } from "@/features/draft/errors";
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
        if (!(error instanceof ApiError)) throw error;
        // 이미 지워진 시안이면 삭제된 것으로 본다.
        if (error.status === 404) return;
        if (error.status === 403) throw new DraftForbiddenError(draftId);
        throw error;
      }
    },
  });
}
