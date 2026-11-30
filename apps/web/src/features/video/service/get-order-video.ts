import { prisma } from "@haru/db";

import { assertOrderOwner } from "@/features/order/lib/assertOrderOwner";
import { getVideoFileSignedUrl } from "@/features/video/service/video-storage";

import type { OrderVideoState } from "@/features/video/types";
import type { Video } from "@haru/db";

// Creatomate 원본 에러는 내부 정보라 개발 환경에서만 화면으로 내려보낸다.
const SHOULD_EXPOSE_VIDEO_ERROR = process.env.NODE_ENV === "development";

// 주문의 현재 제작 상태는 가장 최근 videos row 기준이다.
export async function toOrderVideoState(
  latestVideo: Video | null,
): Promise<OrderVideoState> {
  const videoStoragePath =
    latestVideo?.status === "succeeded" ? latestVideo.videoStoragePath : null;

  return {
    videoStatus: latestVideo?.status ?? null,
    videoUrl: videoStoragePath
      ? await getVideoFileSignedUrl(videoStoragePath)
      : null,
    errorMessage: SHOULD_EXPOSE_VIDEO_ERROR
      ? (latestVideo?.errorMessage ?? null)
      : null,
  };
}

// 주문이 없으면 null. 본인 주문이 아니면 OrderForbiddenError를 던진다.
export async function getOrderVideo(
  orderId: string,
  currentUserId: string | null,
): Promise<OrderVideoState | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { videos: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  if (!order) return null;

  assertOrderOwner(orderId, order.userId, currentUserId);

  return toOrderVideoState(order.videos[0] ?? null);
}
