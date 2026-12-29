"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiError, requestApiJson } from "@/lib/requestApi";

import type { DraftConflict } from "@/features/draft/types";

// 로그인 전 작성한 시안(draftId)과 충돌해 보관된 계정 쪽 시안을 조회한다. 충돌이 없으면 null.
export function useDraftConflict(draftId: string | null) {
  return useQuery({
    queryKey: ["draft-conflict", draftId],
    queryFn: async (): Promise<DraftConflict | null> => {
      try {
        return await requestApiJson<DraftConflict>(
          `/api/drafts/${draftId}/conflict`,
          { errorMessage: "시안을 불러오지 못했습니다." },
        );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: draftId !== null,
    gcTime: 0,
  });
}
