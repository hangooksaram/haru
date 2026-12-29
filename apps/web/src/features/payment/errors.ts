import type { PaymentFailureReason } from "./types";

export class PaymentAmountMismatchError extends Error {}

// 승인됐는지 알 수 없는 실패. 새로 결제하면 이중 결제가 될 수 있어 확인만 다시 해야 한다.
export class PaymentUnconfirmedError extends Error {}

// 토스 승인은 됐지만 우리 DB에 결제 완료를 저장하지 못한 경우. 돈은 이미 빠져나갔다.
export class PaymentNotSavedError extends Error {}

// 결제되지 않은 것이 확실한 실패. message에는 토스가 알려준 거절 사유만 담는다.
export class PaymentFailedError extends Error {
  readonly reason: PaymentFailureReason;

  constructor(reason: PaymentFailureReason, message?: string) {
    super(message);
    this.reason = reason;
  }
}

export class TossPaymentConfirmError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
