"use client";

import { useQuery } from "@tanstack/react-query";

import type { DraftConflict } from "@/features/draft/types";

// 로그인 전 작성한 시안(draftId)과 충돌해 보관된 계정 쪽 시안을 조회한다. 충돌이 없으면 null.
export function useDraftConflict(draftId: string | null) {
  return useQuery({
    queryKey: ["draftConflict", draftId],
    queryFn: async (): Promise<DraftConflict | null> => {
      const response = await fetch(`/api/drafts/${draftId}/conflict`);

      if (response.status === 404) return null;
      if (!response.ok) throw new Error("시안을 불러오지 못했습니다.");

      return response.json();
    },
    enabled: draftId !== null,
    gcTime: 0,
  });
}
