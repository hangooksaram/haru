import Link from "next/link";

import { Button } from "@/components/ui/button";

import type { PaymentFailureReason } from "../types";

type FailureCopy = {
  title: string;
  description: string;
  actionLabel: string;
};

const FAILURE_COPY: Record<PaymentFailureReason, FailureCopy> = {
  canceled: {
    title: "결제를 취소했습니다",
    description: "결제되지 않았습니다. 작성한 내용은 그대로 저장돼 있습니다.",
    actionLabel: "결제하러 가기",
  },
  rejected: {
    title: "결제가 승인되지 않았습니다",
    description: "결제되지 않았습니다. 다른 결제수단으로 다시 시도해 주세요.",
    actionLabel: "다시 결제하기",
  },
  invalid_order: {
    title: "결제를 진행할 수 없습니다",
    description: "주문 정보가 바뀌어 결제하지 않았습니다. 다시 결제해 주세요.",
    actionLabel: "다시 결제하기",
  },
  unauthenticated: {
    title: "로그인이 필요합니다",
    description: "로그인하면 결제를 이어서 확인합니다.",
    actionLabel: "로그인하기",
  },
};

type Props = {
  reason: PaymentFailureReason;
  href: string;
  // 토스가 알려준 거절 사유
  detail?: string;
};

export function PaymentFailureView({ reason, href, detail }: Props) {
  const { title, description, actionLabel } = FAILURE_COPY[reason];

  return (
    <div className="flex flex-col items-center gap-6 py-20 text-center">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">
        {title}
      </h1>
      <div className="text-muted-foreground flex flex-col gap-1 text-sm">
        {detail && <p>{detail}</p>}
        <p>{description}</p>
      </div>
      <Button asChild size="lg">
        <Link href={href}>{actionLabel}</Link>
      </Button>
    </div>
  );
}
