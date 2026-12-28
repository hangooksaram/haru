"use client";

import { useQuery } from "@tanstack/react-query";

import type { RenderStatus } from "../types";

const POLLING_INTERVAL_MS = 3000;

/** 렌더가 완료되거나 실패할 때까지 상태를 주기적으로 확인한다. */
export function useRenderStatus(jobId: string | undefined) {
  return useQuery({
    queryKey: ["poc-render", jobId],
    queryFn: async (): Promise<RenderStatus> => {
      const response = await fetch(`/api/poc/render/${jobId}`);
      // 서버가 재시작되면 작업이 사라지므로 실패로 본다.
      if (response.status === 404) return "failed";
      if (!response.ok) throw new Error("렌더 상태를 확인하지 못했습니다.");

      const { status } = (await response.json()) as { status: RenderStatus };
      return status;
    },
    enabled: jobId !== undefined,
    // 끝난 작업은 창을 다시 열어도 확인하지 않는다.
    staleTime: Infinity,
    refetchInterval: ({ state }) =>
      state.data === "completed" || state.data === "failed"
        ? false
        : POLLING_INTERVAL_MS,
    // 렌더가 길어 다른 탭을 보는 동안에도 확인한다.
    refetchIntervalInBackground: true,
  });
}
