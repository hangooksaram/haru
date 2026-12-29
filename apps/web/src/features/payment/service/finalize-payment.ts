import { prisma } from "@haru/db";

import { OrderNotFoundError } from "@/features/order/errors";
import { assertOrderOwner } from "@/features/order/lib/assertOrderOwner";

import { PaymentAmountMismatchError } from "../errors";

import { completePaidOrder, softDeleteDraft } from "./complete-paid-order";
import { recoverPayment } from "./recover-payment";
import { startPaidOrderVideo } from "./start-paid-order-video";
import { approveTossPayment } from "./toss-payments";

import type { SupabaseClient } from "@supabase/supabase-js";

type FinalizePaymentParams = {
  // 호출자의 세션 클라이언트. 영상 제작 요청 시 주문 사진 서명 URL 발급에 쓴다.
  supabase: SupabaseClient;
  orderId: string;
  paymentKey: string;
  amount: number;
  currentUserId: string | null;
};

export async function finalizePayment({
  supabase,
  orderId,
  paymentKey,
  amount,
  currentUserId,
}: FinalizePaymentParams): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  });

  if (!order) throw new OrderNotFoundError(orderId);
  assertOrderOwner(orderId, order.userId, currentUserId);

  // 정책: 같은 주문의 승인이 다시 요청돼도 시안 삭제를 한 번만 반영한다.
  // 이미 승인 처리된 주문이면 토스 승인 API를 다시 호출하지 않고,
  // 시안 소프트삭제가 아직 안 됐으면(이전 시도 실패 등) 그때 다시 시도한다.
  // 웹훅이 결제를 먼저 저장했으면 영상 제작이 아직이므로 여기서 시작한다.
  if (order.status === "paid") {
    await softDeleteDraft(order.draftId);
    await startPaidOrderVideo(supabase, orderId);
    return;
  }

  // 결과를 저장하지 못한 채 남은 결제가 있으면 먼저 확인한다.
  // 이미 승인된 결제였다면 새 결제는 승인하지 않아 이중 결제를 막는다.
  if (order.payment?.status === "pending") {
    const isRecovered = await recoverPayment(order.payment, order.draftId);
    if (isRecovered) {
      await startPaidOrderVideo(supabase, orderId);
      return;
    }
  }

  // 정책: 승인 요청의 amount가 저장된 주문 금액과 다르면 승인을 거부한다.
  if (order.price !== amount) {
    throw new PaymentAmountMismatchError(orderId);
  }

  // 돈이 빠져나가기 전에 paymentKey를 남긴다. 여기서 실패하면 승인을 요청하지 않는다.
  await savePendingPayment({ orderId, paymentKey, amount });
  await approveTossPayment({ orderId, paymentKey, amount });
  await completePaidOrder({
    orderId,
    draftId: order.draftId,
    paymentKey,
    amount,
    paidAt: new Date(),
  });
  await startPaidOrderVideo(supabase, orderId);
}

type SavePendingPaymentParams = {
  orderId: string;
  paymentKey: string;
  amount: number;
};

async function savePendingPayment({
  orderId,
  paymentKey,
  amount,
}: SavePendingPaymentParams): Promise<void> {
  const data = {
    amount,
    status: "pending",
    pgProvider: "tosspayments",
    pgTransactionId: paymentKey,
  } as const;

  await prisma.payment.upsert({
    where: { orderId },
    create: { orderId, ...data },
    update: data,
  });
}
