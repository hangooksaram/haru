"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { CurrentDraft } from "@/features/draft/types";

export function currentDraftQueryKey(templateId: string) {
  return ["current-draft", templateId] as const;
}

export async function fetchCurrentDraft(
  templateId: string,
): Promise<CurrentDraft | null> {
  return requestApiJson<CurrentDraft | null>(
    `/api/drafts/current?templateId=${encodeURIComponent(templateId)}`,
    { errorMessage: "시안을 불러오지 못했습니다." },
  );
}

// 시안 생성 스텝에 들어올 때마다 서버에서 새로 조회한다.
// 이전 진입 때의 캐시로 지워진 시안을 열지 않도록 화면을 벗어나면 캐시를 바로 버린다(gcTime: 0).
export function useCurrentDraft(templateId: string) {
  return useQuery({
    queryKey: currentDraftQueryKey(templateId),
    queryFn: () => fetchCurrentDraft(templateId),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
