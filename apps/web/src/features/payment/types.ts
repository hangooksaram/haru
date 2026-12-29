// 토스 Payment 객체 중 쓰는 필드만 정의한다.
export type TossPayment = {
  status: string;
  orderId: string;
  totalAmount: number;
  approvedAt: string | null;
};

// 결제되지 않은 이유. 실패 화면의 안내가 이 값에 따라 달라진다.
export type PaymentFailureReason =
  "canceled" | "rejected" | "invalid_order" | "unauthenticated";
