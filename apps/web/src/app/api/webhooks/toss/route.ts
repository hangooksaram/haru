import { NextResponse } from "next/server";

import { verifyTossWebhookSignature } from "@/features/payment/lib/verifyTossWebhookSignature";
import { handleTossWebhook } from "@/features/payment/service/handle-toss-webhook";
import { getServerEnv } from "@/lib/serverEnv";

type PaymentStatusChangedEvent = {
  eventType: "PAYMENT_STATUS_CHANGED";
  data: { orderId: string; paymentKey: string; status: string };
};

function isPaymentStatusChangedEvent(
  value: unknown,
): value is PaymentStatusChangedEvent {
  if (typeof value !== "object" || value === null) return false;
  const { eventType, data } = value as Record<string, unknown>;
  if (eventType !== "PAYMENT_STATUS_CHANGED") return false;
  if (typeof data !== "object" || data === null) return false;
  const payment = data as Record<string, unknown>;
  return (
    typeof payment.orderId === "string" &&
    typeof payment.paymentKey === "string" &&
    typeof payment.status === "string"
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// 토스가 결제 상태가 바뀔 때 POST한다. 10초 안에 200으로 답하지 않으면 최대 7번 다시 보내므로,
// 처리 중 에러는 잡지 않고 500으로 응답해 다시 받는다.
export async function POST(request: Request) {
  const payload = await request.text();

  const isFromToss = verifyTossWebhookSignature({
    payload,
    signatureHeader: request.headers.get("tosspayments-webhook-signature"),
    transmissionTime: request.headers.get(
      "tosspayments-webhook-transmission-time",
    ),
    securityKey: getServerEnv("TOSS_PAYMENTS_SECURITY_KEY"),
  });
  if (!isFromToss) {
    return NextResponse.json(
      { error: "인증에 실패했습니다." },
      { status: 401 },
    );
  }

  const event = parseJson(payload);
  // 쓰지 않는 이벤트는 다시 보내지 않도록 받았다고만 답한다.
  if (isPaymentStatusChangedEvent(event)) await handleTossWebhook(event.data);

  return NextResponse.json({ ok: true });
}
