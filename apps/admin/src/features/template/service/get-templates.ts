import "server-only";

import { prisma } from "@haru/db";

import type { Template } from "@/features/template/types";

export async function getTemplates(): Promise<Template[]> {
  const templates = await prisma.template.findMany({
    orderBy: { createdAt: "desc" },
  });

  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    createdAt: template.createdAt.toISOString(),
    updatedAt: template.updatedAt.toISOString(),
    price: template.price,
    isActive: template.isActive,
    tags: template.tags,
    elements: template.elements,
    duration: template.duration,
    snapshotTime: template.snapshotTime,
    aspectRatio: template.aspectRatio,
    storagePath: template.storagePath,
    summary: template.summary as Template["summary"],
  }));
}
