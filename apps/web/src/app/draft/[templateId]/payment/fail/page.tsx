import { PaymentFailureView } from "@/features/payment/components/PaymentFailureView";

// 구매자가 결제를 취소했을 때 토스가 failUrl에 붙이는 코드
const TOSS_CANCELED_CODE = "PAY_PROCESS_CANCELED";

type Props = {
  params: Promise<{ templateId: string }>;
  searchParams: Promise<{ code?: string }>;
};

// 주소의 message는 누구나 바꿀 수 있어 화면에 쓰지 않고, 코드에 맞는 문구를 보여준다.
export default async function PaymentFailPage({ params, searchParams }: Props) {
  const { templateId } = await params;
  const { code } = await searchParams;

  return (
    <PaymentFailureView
      reason={code === TOSS_CANCELED_CODE ? "canceled" : "rejected"}
      href={`/draft/${templateId}/payment`}
    />
  );
}
