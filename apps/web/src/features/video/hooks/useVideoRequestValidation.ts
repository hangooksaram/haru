"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { VideoRequestValidation } from "@/features/video/types";

const CLIP_WAITING_REFETCH_INTERVAL_MS = 3000;

// /payment에 입장할 때마다 검증하므로 캐시하지 않는다.
export function useVideoRequestValidation(draftId: string | null) {
  return useQuery({
    queryKey: ["video-request-validation", draftId],
    queryFn: () =>
      requestApiJson<VideoRequestValidation>(
        `/api/drafts/${draftId}/video-validation`,
        {
          errorMessage: "영상 요청을 검증하지 못했습니다.",
        },
      ),
    enabled: draftId !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    // 정책: 자르는 중인 클립만 남았으면 자르기가 끝날 때까지 다시 검증한다.
    refetchInterval: ({ state }) =>
      state.data?.isWaitingForClips ? CLIP_WAITING_REFETCH_INTERVAL_MS : false,
  });
}
