import { prisma } from "@haru/db";

import { OrderNotFoundError } from "@/features/order/errors";
import { VideoRenderNotAllowedError } from "@/features/video/errors";
import { canStartVideoRender } from "@/features/video/lib/canStartVideoRender";
import { isVideoRequestValid } from "@/features/video/lib/isVideoRequestValid";
import { buildVideoModifications } from "@/features/video/service/build-video-modifications";
import { requestCreatomateDryRun } from "@/features/video/service/creatomate-dry-run";
import { requestCreatomateRender } from "@/features/video/service/creatomate-render";
import { getServerEnv } from "@/lib/serverEnv";

import type { Video } from "@haru/db";
import type { SupabaseClient } from "@supabase/supabase-js";

const VIDEO_REQUEST_INVALID_MESSAGE = "영상 요청 검증에 실패했습니다.";

// Creatomate가 완료·실패를 알릴 주소. 웹훅 서명이 없어 비밀 토큰으로 발신자를 확인한다.
function buildCreatomateWebhookUrl(): string {
  const url = new URL("/api/webhooks/creatomate", getServerEnv("APP_URL"));
  url.searchParams.set("token", getServerEnv("CREATOMATE_WEBHOOK_SECRET"));
  return url.toString();
}

async function markVideoFailed(
  videoId: string,
  errorMessage: string,
): Promise<void> {
  await prisma.video.update({
    where: { id: videoId },
    data: { status: "failed", errorMessage, finishedAt: new Date() },
  });
}

// 제작 기록이 없을 때만 새로 만들고, 이미 있으면 null을 돌려준다.
// 요청이 동시에 와도 영상이 두 번 제작되지 않도록 주문 row를 잠그고 확인한다.
async function createFirstVideo(orderId: string): Promise<Video | null> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`;

    const existing = await tx.video.findFirst({ where: { orderId } });
    if (existing) return null;

    return tx.video.create({ data: { orderId } });
  });
}

// 주문의 첫 영상 제작을 요청한다. 이미 요청한 주문이면 아무것도 하지 않는다.
// supabase는 호출자의 세션 클라이언트다. 주문 사진의 서명 URL 발급에 쓴다.
export async function startVideoRender(
  supabase: SupabaseClient,
  orderId: string,
): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { photos: true },
  });

  if (!order) throw new OrderNotFoundError(orderId);

  // 정책: 결제완료가 된 주문에 대해서만 영상 제작을 시작한다.
  if (!canStartVideoRender(order.status)) {
    throw new VideoRenderNotAllowedError(orderId);
  }

  // 렌더가 빨리 끝나 웹훅이 먼저 도착해도 찾을 수 있도록 row를 먼저 만들고,
  // 렌더 요청의 metadata에 row id를 실어 보낸다.
  const video = await createFirstVideo(orderId);
  if (!video) return;

  try {
    const modifications = await buildVideoModifications(supabase, {
      // orders.texts는 스키마상 NOT NULL(default "[]")이고 요소는 { name, text }다.
      texts: order.texts as { name: string; text: string }[],
      photos: order.photos,
    });

    // 정책: 영상 제작을 요청할 때 다시 한번 영상 검증을 한다.
    const validation = await requestCreatomateDryRun(
      order.templateId,
      modifications,
    );
    if (!isVideoRequestValid(validation)) {
      await markVideoFailed(
        video.id,
        validation.errors.join("; ") || VIDEO_REQUEST_INVALID_MESSAGE,
      );
      return;
    }

    const render = await requestCreatomateRender({
      templateId: order.templateId,
      modifications,
      webhookUrl: buildCreatomateWebhookUrl(),
      metadata: video.id,
    });

    await prisma.video.update({
      where: { id: video.id },
      data: { renderId: render.id },
    });
  } catch (error) {
    // 요청 단계에서 실패하면 웹훅이 오지 않으므로 여기서 실패로 확정한다.
    await markVideoFailed(
      video.id,
      error instanceof Error ? error.message : String(error),
    );
    throw error;
  }
}
