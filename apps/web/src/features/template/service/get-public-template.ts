import { prisma } from "@haru/db";

import {
  PUBLIC_TEMPLATE_WHERE,
  TEMPLATE_FILES_PATH,
} from "@/features/template/constants";
import { TemplateNotFoundError } from "@/features/template/errors";
import { buildTemplateThumbnailUrl } from "@/features/template/lib/buildTemplateThumbnailUrl";
import { extractPhotoElements } from "@/features/template/lib/extractPhotoElements";
import { resolveTemplateSummary } from "@/features/template/lib/resolveTemplateSummary";

import type {
  TemplateDetail,
  TemplateLang,
  TemplateSummary,
} from "@/features/template/types";
import type { AspectRatio } from "@haru/video-engine/types";

// 공개 처리된 템플릿 1건을 조회한다. 없거나 공개하지 않은 템플릿이면 TemplateNotFoundError.
export async function getPublicTemplate(
  templateId: string,
  lang: TemplateLang,
): Promise<TemplateDetail> {
  const template = await prisma.template.findFirst({
    where: { id: templateId, ...PUBLIC_TEMPLATE_WHERE },
    select: {
      id: true,
      name: true,
      price: true,
      tags: true,
      duration: true,
      elements: true,
      summary: true,
      thumbnailStoragePath: true,
      thumbnailUpdatedAt: true,
      storagePath: true,
      aspectRatio: true,
    },
  });

  if (!template) throw new TemplateNotFoundError(templateId);

  return {
    id: template.id,
    name: template.name,
    price: template.price,
    tags: template.tags,
    duration: template.duration,
    photoCount: extractPhotoElements(template.elements).length,
    summary: resolveTemplateSummary(
      template.summary as TemplateSummary | null,
      lang,
    ),
    thumbnailUrl: buildTemplateThumbnailUrl(template),
    // 등록할 때 16:9, 9:16, 1:1만 저장한다.
    aspectRatio: template.aspectRatio as AspectRatio,
    previewUrl: `${TEMPLATE_FILES_PATH}/${template.storagePath}/files/index.html`,
  };
}
