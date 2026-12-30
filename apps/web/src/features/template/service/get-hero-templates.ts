import { unstable_cache } from "next/cache";

import { prisma } from "@haru/db";

import {
  PUBLIC_TEMPLATE_WHERE,
  PUBLIC_TEMPLATES_REVALIDATE_SECONDS,
} from "@/features/template/constants";
import { buildTemplateThumbnailUrl } from "@/features/template/lib/buildTemplateThumbnailUrl";

import type { TemplateSummary } from "@/features/template/types";

// 랜딩 히어로(DesktopHeroVideo, VideoSlider)에 노출할 대표 템플릿 4개를 조회한다.
export const getHeroTemplates = unstable_cache(
  async (): Promise<
    {
      id: string;
      name: string;
      thumbnailUrl: string | null;
      tags: string[];
      summary: TemplateSummary | null;
    }[]
  > => {
    const templates = await prisma.template.findMany({
      where: PUBLIC_TEMPLATE_WHERE,
      orderBy: { sortOrder: "asc" },
      take: 4,
      select: {
        id: true,
        name: true,
        thumbnailStoragePath: true,
        thumbnailUpdatedAt: true,
        tags: true,
        summary: true,
      },
    });

    return templates.map((template) => ({
      id: template.id,
      name: template.name,
      thumbnailUrl: buildTemplateThumbnailUrl(template),
      tags: template.tags,
      summary: template.summary as TemplateSummary | null,
    }));
  },
  ["getHeroTemplates"],
  { revalidate: PUBLIC_TEMPLATES_REVALIDATE_SECONDS },
);
