import { prisma } from "@haru/db";

import { decidePaymentRecoveryAction } from "../lib/decidePaymentRecoveryAction";

import { completePaidOrder } from "./complete-paid-order";
import { getTossPayment } from "./toss-payments";

import type { Payment } from "@haru/db";
import type { SupabaseClient } from "@supabase/supabase-js";

// 승인 전에 저장해 둔 결제(pending)를 토스에 조회해 마무리한다. 결제 완료로 처리했으면 true.
export async function recoverPayment(
  supabase: SupabaseClient,
  payment: Payment,
  draftId: string,
): Promise<boolean> {
  const { orderId, amount, pgTransactionId: paymentKey } = payment;
  const tossPayment = await getTossPayment(paymentKey);
  const action = decidePaymentRecoveryAction(tossPayment, { orderId, amount });

  if (action === "wait") return false;

  if (action === "fail") {
    // 조회하는 사이 새 결제가 시작됐으면 paymentKey가 바뀌므로 건드리지 않는다.
    await prisma.payment.updateMany({
      where: { orderId, pgTransactionId: paymentKey, status: "pending" },
      data: { status: "failed" },
    });
    return false;
  }

  await completePaidOrder({
    supabase,
    orderId,
    draftId,
    paymentKey,
    amount,
    paidAt: tossPayment?.approvedAt
      ? new Date(tossPayment.approvedAt)
      : new Date(),
  });

  return true;
}

// 유저의 주문 중 승인 결과를 저장하지 못한 결제를 모두 복구한다. 복구한 건수를 돌려준다.
export async function recoverUserPayments(
  supabase: SupabaseClient,
  userId: string,
): Promise<number> {
  const payments = await prisma.payment.findMany({
    where: { status: "pending", order: { userId, status: "pending_payment" } },
    include: { order: { select: { draftId: true } } },
  });

  const results = await Promise.all(
    payments.map(async ({ order, ...payment }) => {
      try {
        return await recoverPayment(supabase, payment, order.draftId);
      } catch (error) {
        // 한 건이 실패해도 나머지는 복구한다. 실패한 건은 pending으로 남아 다음에 다시 시도된다.
        console.error("[recoverUserPayments] failed", payment.orderId, error);
        return false;
      }
    }),
  );

  return results.filter(Boolean).length;
}
