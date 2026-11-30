"use client";

import { useMutation } from "@tanstack/react-query";

import { DraftRestoreConflictError } from "@/features/draft/errors";

import type { CurrentDraft } from "@/features/draft/types";

// 충돌로 보관된 계정 쪽 시안을 복구한다. 서버는 로그인 전 작성한 시안을 소프트 삭제한다.
export function useRestoreDraft() {
  return useMutation({
    mutationFn: async (draftId: string): Promise<CurrentDraft> => {
      const response = await fetch(`/api/drafts/${draftId}/restore`, {
        method: "POST",
      });

      if (response.status === 409) {
        throw new DraftRestoreConflictError(draftId);
      }
      if (!response.ok) throw new Error("시안을 불러오지 못했습니다.");

      return response.json();
    },
  });
}
