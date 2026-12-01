import { prisma } from "@haru/db";

import {
  getCreatomateTemplate,
  requestCreatomateSourceRender,
} from "@/lib/creatomate";
import { buildThumbnailRenderSource } from "@/features/template/lib/buildThumbnailRenderSource";
import { getTemplateThumbnailPath } from "@/features/template/lib/getTemplateThumbnailPath";
import { uploadThumbnailFile } from "@/features/template/service/thumbnail-storage";
import { waitForCreatomateRender } from "@/features/template/service/wait-for-creatomate-render";

export type ThumbnailRefreshResult =
  | { success: true; id: string }
  | {
      success: false;
      step: "validate" | "fetch" | "render" | "upload" | "save";
      message: string;
    };

// 템플릿의 snapshot_time 시점을 jpg로 렌더해 R2 공개 버킷에 덮어쓰고, 경로와 갱신 시각을 저장한다.
// 실패해도 자동 재시도하지 않는다(어드민이 버튼을 다시 누른다). 상세 오류는 서버 로그에만 남긴다.
export async function refreshTemplateThumbnail(
  id: string,
): Promise<ThumbnailRefreshResult> {
  const template = await prisma.template.findUnique({
    where: { id },
    select: { snapshotTime: true },
  });

  if (!template) {
    return {
      success: false,
      step: "validate",
      message: "가져오지 않은 템플릿입니다.",
    };
  }
  if (template.snapshotTime === null) {
    return {
      success: false,
      step: "validate",
      message: "snapshot_time이 비어 있습니다.",
    };
  }

  let detail;
  try {
    detail = await getCreatomateTemplate(id);
  } catch (error) {
    console.error("[썸네일 갱신] 외부 조회 실패", error);
    detail = null;
  }
  if (!detail) {
    return {
      success: false,
      step: "fetch",
      message: "템플릿 정보를 가져오지 못했습니다.",
    };
  }

  let imageUrl: string;
  try {
    const render = await requestCreatomateSourceRender(
      buildThumbnailRenderSource(detail.source, template.snapshotTime),
    );
    imageUrl = await waitForCreatomateRender(render.id);
  } catch (error) {
    console.error("[썸네일 갱신] 렌더 실패", error);
    return {
      success: false,
      step: "render",
      message: "썸네일 렌더에 실패했습니다.",
    };
  }

  const path = getTemplateThumbnailPath(id);
  try {
    const response = await fetch(imageUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`렌더 결과 다운로드 실패: ${response.status}`);
    }
    await uploadThumbnailFile(
      path,
      new Uint8Array(await response.arrayBuffer()),
    );
  } catch (error) {
    console.error("[썸네일 갱신] 업로드 실패", error);
    return {
      success: false,
      step: "upload",
      message: "썸네일 저장소 업로드에 실패했습니다.",
    };
  }

  try {
    await prisma.template.update({
      where: { id },
      data: { thumbnailStoragePath: path, thumbnailUpdatedAt: new Date() },
    });
  } catch (error) {
    console.error("[썸네일 갱신] DB 저장 실패", error);
    return {
      success: false,
      step: "save",
      message: "DB 저장 중 오류가 발생했습니다.",
    };
  }

  return { success: true, id };
}
