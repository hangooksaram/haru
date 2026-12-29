import { getServerEnv } from "@/lib/serverEnv";

import { TossPaymentConfirmError } from "../errors";

import type { TossPayment } from "../types";

const TOSS_PAYMENTS_API_URL = "https://api.tosspayments.com/v1/payments";

// 앞선 요청에서 이미 승인됐을 수 있어 거절로 다루면 안 되는 코드
const ALREADY_PROCESSED_CODES = [
  "ALREADY_PROCESSED_PAYMENT",
  "ALREADY_COMPLETED_PAYMENT",
  "ALREADY_PROCESSING_REQUEST",
];

function buildTossAuthHeader(): string {
  const secretKey = getServerEnv("TOSS_PAYMENTS_SECRET_KEY");
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

type ApproveTossPaymentParams = {
  orderId: string;
  paymentKey: string;
  amount: number;
};

export async function approveTossPayment({
  orderId,
  paymentKey,
  amount,
}: ApproveTossPaymentParams): Promise<void> {
  const response = await fetch(`${TOSS_PAYMENTS_API_URL}/confirm`, {
    method: "POST",
    headers: {
      Authorization: buildTossAuthHeader(),
      "Content-Type": "application/json",
      // 같은 키로 다시 요청하면 토스가 승인을 반복하지 않고 첫 응답을 그대로 돌려준다.
      // 그래서 승인 뒤 DB 저장에 실패해도 처음부터 다시 실행할 수 있다.
      // paymentKey만 쓰면 다른 주문의 승인 응답을 돌려받을 수 있어 orderId도 넣는다.
      "Idempotency-Key": `${orderId}:${paymentKey}`,
    },
    body: JSON.stringify({ paymentKey, orderId, amount }),
  });

  if (response.ok) return;

  // 토스 서버 오류(5xx)나 앞선 요청이 처리 중(409)이면 승인 여부를 알 수 없으므로
  // 거절(TossPaymentConfirmError)로 다루지 않는다.
  if (response.status >= 500 || response.status === 409) {
    throw new Error(`토스 승인 결과를 알 수 없습니다: ${response.status}`);
  }

  const result = await response.json();

  if (ALREADY_PROCESSED_CODES.includes(result.code)) {
    throw new Error(`이미 처리된 결제입니다: ${result.code}`);
  }

  throw new TossPaymentConfirmError(
    response.status,
    result.code,
    result.message,
  );
}

// 토스에 없는 결제면 null
export async function getTossPayment(
  paymentKey: string,
): Promise<TossPayment | null> {
  const response = await fetch(
    `${TOSS_PAYMENTS_API_URL}/${encodeURIComponent(paymentKey)}`,
    { headers: { Authorization: buildTossAuthHeader() } },
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`토스 결제 조회에 실패했습니다: ${response.status}`);
  }

  return (await response.json()) as TossPayment;
}
