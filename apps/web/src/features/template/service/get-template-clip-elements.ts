import { prisma } from "@haru/db";

import { TemplateNotFoundError } from "@/features/template/errors";
import { extractClipElements } from "@/features/template/lib/extractClipElements";

import type { TemplateClipElement } from "@/features/template/types";

export async function getTemplateClipElements(
  templateId: string,
): Promise<TemplateClipElement[]> {
  const template = await prisma.template.findUnique({
    where: { id: templateId },
    select: { elements: true },
  });

  if (!template) throw new TemplateNotFoundError(templateId);

  return extractClipElements(template.elements);
}
