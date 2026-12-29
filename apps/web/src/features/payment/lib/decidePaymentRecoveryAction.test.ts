import { describe, expect, it } from "vitest";

import { decidePaymentRecoveryAction } from "./decidePaymentRecoveryAction";

const EXPECTED = { orderId: "order-1", amount: 10000 };
const PAID = {
  status: "DONE",
  orderId: "order-1",
  totalAmount: 10000,
  approvedAt: null,
};

describe("decidePaymentRecoveryAction", () => {
  it("승인됐고 주문과 금액이 맞으면 완료한다", () => {
    expect(decidePaymentRecoveryAction(PAID, EXPECTED)).toBe("complete");
  });

  it("아직 승인될 수 있는 결제면 기다린다", () => {
    const payment = { ...PAID, status: "IN_PROGRESS" };
    expect(decidePaymentRecoveryAction(payment, EXPECTED)).toBe("wait");
  });

  it.each([
    ["토스에 없는 결제", null],
    ["만료된 결제", { ...PAID, status: "EXPIRED" }],
    ["취소된 결제", { ...PAID, status: "CANCELED" }],
    ["다른 주문의 결제", { ...PAID, orderId: "order-2" }],
    ["금액이 다른 결제", { ...PAID, totalAmount: 100 }],
  ])("%s는 완료하지 않는다", (_, payment) => {
    expect(decidePaymentRecoveryAction(payment, EXPECTED)).toBe("fail");
  });
});
