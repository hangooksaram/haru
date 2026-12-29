import { prisma } from "@haru/db";

import { PaymentNotSavedError } from "../errors";

type CompletePaidOrderParams = {
  orderId: string;
  draftId: string;
  paymentKey: string;
  amount: number;
  paidAt: Date;
};

// 토스 승인이 확인된 결제를 DB에 반영한다.
// 웹훅에서도 부르므로 유저 세션이 필요한 영상 제작은 여기서 시작하지 않는다.
export async function completePaidOrder({
  orderId,
  draftId,
  paymentKey,
  amount,
  paidAt,
}: CompletePaidOrderParams): Promise<void> {
  await savePaidOrder({ orderId, paymentKey, amount, paidAt });
  await softDeleteDraft(draftId);
}

type SavePaidOrderParams = {
  orderId: string;
  paymentKey: string;
  amount: number;
  paidAt: Date;
};

// 결제 확정 사실(payments, orders.status)은 반드시 기록되어야 하므로 시안
// 소프트삭제와 분리된 트랜잭션으로 처리한다. 소프트삭제가 실패해도 결제 확정
// 자체는 실패시키지 않는다 (아래 softDeleteDraft에서 best-effort로 재시도).
// 결제 화면과 웹훅이 동시에 저장해도 먼저 온 쪽만 반영한다.
async function savePaidOrder({
  orderId,
  paymentKey,
  amount,
  paidAt,
}: SavePaidOrderParams): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: { not: "paid" } },
        data: { status: "paid" },
      });
      if (count === 0) return;

      await tx.payment.update({
        where: { orderId },
        data: { status: "paid", pgTransactionId: paymentKey, amount, paidAt },
      });
    });
  } catch (error) {
    console.error("[completePaidOrder] payment save failed", orderId, error);
    throw new PaymentNotSavedError(orderId);
  }
}

// 정책: 승인에 성공하면 해당 주문의 시안을 소프트 삭제한다. (주문:시안 = 1:1)
// best-effort: 결제 확정과 분리되어 있으므로 실패해도 삼키고, 다음 확인 요청에서
// deletedAt이 비어 있으면 다시 시도된다.
export async function softDeleteDraft(draftId: string): Promise<void> {
  try {
    // 결제 화면과 웹훅이 모두 부르므로 이미 삭제된 시안이면 0건이 정상이다.
    await prisma.draft.updateMany({
      where: { id: draftId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  } catch (error) {
    console.error(
      "[completePaidOrder] draft soft-delete failed",
      draftId,
      error,
    );
  }
}
