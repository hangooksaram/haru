type Params = {
  templateId: string;
  orderId: string;
  paymentKey: string;
  amount: number;
};

// 로그인한 뒤 새로 결제하지 않고 같은 결제를 다시 확인하도록 결제 확인 주소로 돌아온다.
export function buildPaymentLoginPath({
  templateId,
  orderId,
  paymentKey,
  amount,
}: Params): string {
  const query = new URLSearchParams({
    orderId,
    paymentKey,
    amount: String(amount),
  });
  const next = `/draft/${templateId}/payment/success?${query}`;

  return `/login?next=${encodeURIComponent(next)}`;
}
