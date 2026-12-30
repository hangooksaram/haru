import { unstable_cache } from "next/cache";

import { prisma } from "@haru/db";

import {
  PUBLIC_TEMPLATE_WHERE,
  PUBLIC_TEMPLATES_REVALIDATE_SECONDS,
} from "@/features/template/constants";
import { buildTemplateThumbnailUrl } from "@/features/template/lib/buildTemplateThumbnailUrl";
import { extractPhotoElements } from "@/features/template/lib/extractPhotoElements";

import type { Template, TemplateSummary } from "@/features/template/types";

// 템플릿 선택(노션 "템플릿 선택" 문서) 화면에 노출할, 공개 처리된 템플릿만 조회한다.
export const getPublicTemplates = unstable_cache(
  async (): Promise<Template[]> => {
    const templates = await prisma.template.findMany({
      where: PUBLIC_TEMPLATE_WHERE,
      orderBy: { sortOrder: "asc" },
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
      },
    });

    return templates.map((template) => ({
      id: template.id,
      name: template.name,
      price: template.price,
      tags: template.tags,
      duration: template.duration,
      photoCount: extractPhotoElements(template.elements).length,
      summary: template.summary as TemplateSummary | null,
      thumbnailUrl: buildTemplateThumbnailUrl(template),
    }));
  },
  ["getPublicTemplates"],
  { revalidate: PUBLIC_TEMPLATES_REVALIDATE_SECONDS },
);
