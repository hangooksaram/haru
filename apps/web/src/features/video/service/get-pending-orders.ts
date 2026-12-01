import { prisma } from "@haru/db";

import { buildTemplateThumbnailUrl } from "@/features/template/lib/buildTemplateThumbnailUrl";

import type { PendingOrderVideo } from "@/features/video/types";

export async function getPendingOrders(
  userId: string,
): Promise<PendingOrderVideo[]> {
  const orders = await prisma.order.findMany({
    where: { userId, status: "pending_payment" },
    orderBy: { updatedAt: "desc" },
    include: {
      template: {
        select: {
          name: true,
          thumbnailStoragePath: true,
          thumbnailUpdatedAt: true,
        },
      },
    },
  });

  return orders.map((order) => ({
    id: order.id,
    templateId: order.templateId,
    templateName: order.template.name,
    templateThumbnailUrl: buildTemplateThumbnailUrl(order.template),
    updatedAt: order.updatedAt,
  }));
}
