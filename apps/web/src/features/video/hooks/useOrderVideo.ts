"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { OrderVideoState } from "@/features/video/types";

const POLLING_INTERVAL_MS = 5000;

type OrderVideoResponse = {
  video_status: OrderVideoState["videoStatus"];
  video_url: string | null;
  error_message: string | null;
};

// 완료·실패 알림은 서버(웹훅)로만 오므로, 끝날 때까지 주기적으로 상태를 다시 조회한다.
export function useOrderVideo(orderId: string) {
  return useQuery({
    queryKey: ["order-video", orderId],
    queryFn: async (): Promise<OrderVideoState> => {
      const data = await requestApiJson<OrderVideoResponse>(
        `/api/orders/${orderId}/video`,
        {
          errorMessage: "영상 상태를 불러오지 못했습니다.",
        },
      );

      return {
        videoStatus: data.video_status,
        videoUrl: data.video_url,
        errorMessage: data.error_message,
      };
    },
    refetchInterval: (query) => {
      const status = query.state.data?.videoStatus;
      if (status === "succeeded" || status === "failed") return false;
      return POLLING_INTERVAL_MS;
    },
  });
}
