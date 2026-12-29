import { prisma } from "@haru/db";

import { recoverPayment } from "./recover-payment";

type TossWebhookPayment = {
  orderId: string;
  paymentKey: string;
  status: string;
};

// 결제 화면이 결과를 저장하지 못한 결제를 마무리한다. 웹훅의 상태는 그대로 믿지 않고 토스에 다시 조회한다.
// 유저 세션이 없어 주문 사진을 읽을 수 없으므로, 영상 제작은 유저가 결제 화면이나 내 영상에 들어올 때 시작한다.
export async function handleTossWebhook({
  orderId,
  paymentKey,
  status,
}: TossWebhookPayment): Promise<void> {
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    include: { order: { select: { draftId: true } } },
  });

  if (payment?.pgTransactionId !== paymentKey) {
    // 승인을 요청하기 전에 paymentKey를 저장하므로, 승인된 결제가 여기로 오면 직접 확인해야 한다.
    if (status === "DONE") {
      console.error("[handleTossWebhook] unknown approved payment", orderId);
    }
    return;
  }

  if (payment.status !== "pending") return;

  await recoverPayment(payment, payment.order.draftId);
}
