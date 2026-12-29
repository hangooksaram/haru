import { prisma } from "@haru/db";

import { TemplateNotFoundError } from "@/features/template/errors";
import { extractTemplatePhotoElements } from "@/features/template/lib/extractTemplatePhotoElements";

import type { TemplatePhotoElement } from "@/features/template/types";

export async function getTemplatePhotoElements(
  templateId: string,
): Promise<TemplatePhotoElement[]> {
  const template = await prisma.template.findUnique({
    where: { id: templateId },
    select: { elements: true },
  });

  if (!template) throw new TemplateNotFoundError(templateId);

  return extractTemplatePhotoElements(template.elements);
}
