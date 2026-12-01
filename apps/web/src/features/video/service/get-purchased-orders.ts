import { prisma } from "@haru/db";

import { buildTemplateThumbnailUrl } from "@/features/template/lib/buildTemplateThumbnailUrl";
import { toOrderVideoState } from "@/features/video/service/get-order-video";

import type { PurchasedOrderVideo } from "@/features/video/types";

export async function getPurchasedOrders(
  userId: string,
): Promise<PurchasedOrderVideo[]> {
  const orders = await prisma.order.findMany({
    where: { userId, status: "paid" },
    orderBy: { payment: { paidAt: "desc" } },
    include: {
      template: {
        select: {
          name: true,
          thumbnailStoragePath: true,
          thumbnailUpdatedAt: true,
        },
      },
      payment: true,
      // 주문의 현재 제작 상태는 가장 최근 row 기준이다.
      videos: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return Promise.all(
    orders.map(async (order) => ({
      id: order.id,
      templateId: order.templateId,
      templateName: order.template.name,
      templateThumbnailUrl: buildTemplateThumbnailUrl(order.template),
      // 결제 확정은 payments 행 생성과 같은 트랜잭션에서 이뤄지므로 paid 주문엔 항상 결제 기록이 있다.
      purchasedAt: order.payment?.paidAt ?? order.updatedAt,
      ...(await toOrderVideoState(order.videos[0] ?? null)),
    })),
  );
}
