import { prisma } from "@haru/db";

import { decideVideoWebhookAction } from "@/features/video/lib/decideVideoWebhookAction";
import { uploadVideoFile } from "@/features/video/service/video-storage";

import type { CreatomateRender } from "@/features/video/service/creatomate-render";

const VIDEO_DOWNLOAD_FILENAME = "haru-video.mp4";

// Creatomate 결과 파일을 내려받아 자체 저장소에 올리고 저장 경로를 돌려준다.
async function copyRenderFileToStorage(
  sourceUrl: string,
  path: string,
  fallbackContentType: string,
  contentDisposition?: string,
): Promise<string> {
  const response = await fetch(sourceUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`결과 파일 다운로드 실패: ${response.status} ${sourceUrl}`);
  }

  await uploadVideoFile({
    path,
    body: new Uint8Array(await response.arrayBuffer()),
    contentType: response.headers.get("Content-Type") ?? fallbackContentType,
    contentDisposition,
  });

  return path;
}

// 템플릿에 snapshot_time이 없으면 썸네일은 null이다. snapshot_time이 없어도 snapshot_url이 오는데
// 그 주소에 파일이 없을 수 있어, 썸네일 저장 실패는 제작 실패로 보지 않고 null로 둔다.
async function copyThumbnailToStorage(
  render: CreatomateRender,
  path: string,
): Promise<string | null> {
  if (!render.snapshot_url) return null;

  try {
    return await copyRenderFileToStorage(
      render.snapshot_url,
      path,
      "image/jpeg",
    );
  } catch (error) {
    console.error(
      "[handleCreatomateWebhook] thumbnail copy failed",
      render.id,
      error,
    );
    return null;
  }
}

// 같은 알림이 동시에 여러 번 와도 한 번만 반영되도록 제작 중인 row만 갱신한다.
async function finishVideo(
  videoId: string,
  data: {
    status: "succeeded" | "failed";
    renderId: string;
    videoStoragePath?: string;
    thumbnailStoragePath?: string | null;
    errorMessage?: string | null;
  },
): Promise<void> {
  await prisma.video.updateMany({
    where: { id: videoId, status: "rendering" },
    data: { ...data, finishedAt: new Date() },
  });
}

export async function handleCreatomateWebhook(
  render: CreatomateRender,
): Promise<void> {
  // 렌더 요청 응답보다 웹훅이 먼저 와서 render_id가 아직 비어 있을 수 있어 metadata(row id)로도 찾는다.
  const video = await prisma.video.findFirst({
    where: {
      OR: [
        { renderId: render.id },
        ...(render.metadata ? [{ id: render.metadata }] : []),
      ],
    },
  });

  if (!video) {
    console.error("[handleCreatomateWebhook] video not found", render.id);
    return;
  }

  const action = decideVideoWebhookAction(video.status, render.status);
  if (action === "ignore") return;

  if (action === "fail") {
    await finishVideo(video.id, {
      status: "failed",
      renderId: render.id,
      errorMessage: render.error_message ?? null,
    });
    return;
  }

  try {
    if (!render.url) throw new Error("완료 알림에 결과 영상 URL이 없습니다.");

    const videoStoragePath = await copyRenderFileToStorage(
      render.url,
      `${video.orderId}/${video.id}.mp4`,
      "video/mp4",
      `attachment; filename="${VIDEO_DOWNLOAD_FILENAME}"`,
    );

    const thumbnailStoragePath = await copyThumbnailToStorage(
      render,
      `${video.orderId}/${video.id}.jpg`,
    );

    await finishVideo(video.id, {
      status: "succeeded",
      renderId: render.id,
      videoStoragePath,
      thumbnailStoragePath,
    });
  } catch (error) {
    // 결과 파일을 옮기지 못하면 실패로 처리한다.
    const message = error instanceof Error ? error.message : String(error);
    await finishVideo(video.id, {
      status: "failed",
      renderId: render.id,
      errorMessage: `결과 파일 저장 실패: ${message}`,
    });
  }
}
