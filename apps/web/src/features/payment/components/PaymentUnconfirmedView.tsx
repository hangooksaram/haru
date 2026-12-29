import Link from "next/link";

import { Button } from "@/components/ui/button";

type Props = {
  // 토스 승인은 확인됐고 저장만 못 했으면 true, 승인 여부 자체를 모르면 false
  isApproved: boolean;
  onRetry: () => void;
};

// 돈이 이미 빠져나갔을 수 있는 상태라, 새로 결제하는 화면으로 보내지 않고 확인만 다시 한다.
export function PaymentUnconfirmedView({ isApproved, onRetry }: Props) {
  return (
    <div className="flex flex-col items-center gap-6 py-20 text-center">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">
        {isApproved ? "결제가 완료되었습니다" : "결제를 확인하고 있습니다"}
      </h1>
      <p className="text-muted-foreground text-sm">
        {isApproved
          ? "주문을 처리하고 있습니다. 다시 결제하지 마세요."
          : "결제가 이미 처리됐을 수 있습니다. 다시 결제하지 마세요."}
        <br />
        잠시 후 내 영상에서 확인할 수 있습니다.
      </p>
      <div className="flex gap-2">
        <Button size="lg" variant="outline" onClick={onRetry}>
          다시 확인하기
        </Button>
        <Button asChild size="lg">
          <Link href="/my-videos">내 영상 보기</Link>
        </Button>
      </div>
    </div>
  );
}
