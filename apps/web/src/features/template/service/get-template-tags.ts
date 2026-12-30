import { unstable_cache } from "next/cache";

import { prisma } from "@haru/db";

import {
  PUBLIC_TEMPLATE_WHERE,
  PUBLIC_TEMPLATES_REVALIDATE_SECONDS,
} from "@/features/template/constants";
import { extractUniqueTags } from "@/features/template/lib/extractUniqueTags";

// 카테고리 선택(노션 "카테고리 선택" 문서) 화면에 보여줄, 공개 템플릿에 실제로 쓰인 태그만 중복 제거해 반환한다.
export const getTemplateTags = unstable_cache(
  async (): Promise<string[]> => {
    const templates = await prisma.template.findMany({
      where: PUBLIC_TEMPLATE_WHERE,
      select: { tags: true },
    });

    return extractUniqueTags(templates.map((template) => template.tags));
  },
  ["getTemplateTags"],
  { revalidate: PUBLIC_TEMPLATES_REVALIDATE_SECONDS },
);
