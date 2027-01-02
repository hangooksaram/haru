"use client";

import { useEffect } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { clipTrimStatusQueryKey } from "@/features/draft/lib/draftClipKeys";
import { draftQueryKey } from "@/features/draft/lib/draftQueryKey";
import { mergeClipTrimStatuses } from "@/features/draft/lib/mergeClipTrimStatuses";
import { requestApiJson } from "@/lib/requestApi";

import type { Draft } from "@/features/draft/types";

const REFETCH_INTERVAL_MS = 3000;

// 자르는 중인 클립이 있으면 끝날 때까지 시안을 다시 조회해 상태를 반영한다.
export function useClipTrimStatus(draft: Draft | undefined) {
  const queryClient = useQueryClient();
  const draftId = draft?.id ?? null;
  const isTrimming =
    draft?.clips.some(({ trimStatus }) => trimStatus === "trimming") ?? false;

  const { data: freshClips } = useQuery({
    queryKey: clipTrimStatusQueryKey(draftId),
    queryFn: async () => {
      const fresh = await requestApiJson<Draft>(`/api/drafts/${draftId}`, {
        errorMessage: "클립 상태를 확인하지 못했습니다.",
      });

      return fresh.clips;
    },
    enabled: isTrimming,
    refetchInterval: REFETCH_INTERVAL_MS,
    // 방금 저장한 클립은 자르는 중이므로 바로 조회하지 않고 다음 간격부터 조회한다.
    staleTime: REFETCH_INTERVAL_MS,
    gcTime: 0,
  });

  useEffect(() => {
    if (!freshClips) return;

    queryClient.setQueryData<Draft>(draftQueryKey(draftId), (previous) =>
      previous
        ? {
            ...previous,
            clips: mergeClipTrimStatuses(previous.clips, freshClips),
          }
        : previous,
    );
  }, [freshClips, queryClient, draftId]);
}
