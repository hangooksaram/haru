import type { TossPayment } from "../types";

export type PaymentRecoveryAction = "complete" | "wait" | "fail";

// 아직 승인될 수 있는 상태
const UNSETTLED_STATUSES = ["READY", "IN_PROGRESS", "WAITING_FOR_DEPOSIT"];

// 승인 전에 저장해 둔 결제(pending)를 토스 조회 결과에 따라 어떻게 처리할지 정한다.
export function decidePaymentRecoveryAction(
  tossPayment: TossPayment | null,
  expected: { orderId: string; amount: number },
): PaymentRecoveryAction {
  if (!tossPayment) return "fail";
  if (UNSETTLED_STATUSES.includes(tossPayment.status)) return "wait";

  // 다른 주문의 paymentKey로 결제 완료 처리되지 않게 주문과 금액도 확인한다.
  const isPaid =
    tossPayment.status === "DONE" &&
    tossPayment.orderId === expected.orderId &&
    tossPayment.totalAmount === expected.amount;

  return isPaid ? "complete" : "fail";
}
