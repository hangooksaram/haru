"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { VideoRequestValidation } from "@/features/video/types";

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
  });
}
