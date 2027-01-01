import Link from "next/link";
import { Info, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CTA_BUTTON } from "@/lib/styles";
import { cn } from "@/lib/utils";

export type PaymentSummaryItem = {
  label: string;
  value: string;
  href: string;
  actionLabel: string;
  note?: string;
};

type Props = {
  templateName: string;
  price: number | null | undefined;
  items: PaymentSummaryItem[];
  payLabel: string;
  onPayClick: () => void;
  isPayDisabled: boolean;
  isValidating: boolean;
  showLoginNotice: boolean;
  message: string | null;
  validationErrors: string[] | null;
  // 자르는 중인 클립만 남아 기다리는 중인지
  isWaitingForClips: boolean;
  isValidationError: boolean;
};

export function PaymentSummaryCard({
  templateName,
  price,
  items,
  payLabel,
  onPayClick,
  isPayDisabled,
  isValidating,
  showLoginNotice,
  message,
  validationErrors,
  isWaitingForClips,
  isValidationError,
}: Props) {
  return (
    <aside
      aria-label="주문 요약"
      className="bg-card flex min-w-0 flex-col gap-5 rounded-2xl p-5 shadow-xl md:sticky md:top-36"
    >
      <div className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm">주문 확인</p>
        <h2 className="text-xl font-extrabold text-balance">{templateName}</h2>
      </div>

      <ul className="flex flex-col border-t">
        {items.map((item) => (
          <li
            key={item.label}
            className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 border-b py-3"
          >
            <span className="text-base font-semibold">{item.label}</span>
            <span
              title={item.value}
              className="text-muted-foreground truncate text-base"
            >
              {item.value}
            </span>
            <Link
              href={item.href}
              aria-label={`${item.label} ${item.actionLabel}`}
              className="text-foreground hover:bg-muted rounded-md px-2 py-1 text-sm font-semibold"
            >
              {item.actionLabel}
            </Link>
            {item.note && (
              <p className="text-muted-foreground col-span-full text-xs">
                {item.note}
              </p>
            )}
          </li>
        ))}
      </ul>

      {isWaitingForClips && (
        <p
          role="status"
          className="bg-muted flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm"
        >
          <Loader2
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0 animate-spin"
          />
          클립을 준비하고 있어요. 잠시만 기다려 주세요.
        </p>
      )}

      {validationErrors && !isWaitingForClips && (
        <div className="bg-destructive/10 text-destructive flex flex-col gap-1.5 rounded-lg px-3 py-2.5 text-sm">
          <p className="font-semibold">
            고쳐야 할 내용이 있어요. 위 항목에서 수정한 뒤 결제할 수 있어요.
          </p>
          <ul className="list-disc pl-4">
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {isValidationError && (
        <p className="text-destructive text-sm">
          영상 요청 내용을 확인하지 못했습니다.
        </p>
      )}

      {price != null && (
        <div className="flex items-baseline justify-between">
          <span className="text-base font-semibold">결제 금액</span>
          <span className="text-2xl font-extrabold tabular-nums">
            {price.toLocaleString("ko-KR")}원
          </span>
        </div>
      )}

      {showLoginNotice && (
        <p className="bg-muted flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm">
          <Info className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
          결제하려면 간편 로그인이 필요해요. 작성한 내용은 그대로 유지돼요.
        </p>
      )}

      {message && (
        <p className="text-warning-deep text-base font-medium">{message}</p>
      )}

      <div className="flex flex-col gap-2">
        <Button
          variant="brand"
          className={cn(CTA_BUTTON, "w-full")}
          onClick={onPayClick}
          disabled={isPayDisabled}
        >
          {isValidating && (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          )}
          {/* 결제할 수 없을 때(검증 중·실패, 주문 생성 중)는 반짝이지 않도록 문구 효과를 끈다. */}
          <span
            className={cn(
              !isPayDisabled &&
                "animate-[pay-text-sweep_3.2s_cubic-bezier(0.4,0,0.2,1)_infinite] bg-[linear-gradient(100deg,var(--brand-foreground)_38%,white_50%,var(--brand-foreground)_62%)] bg-size-[250%_100%] bg-clip-text text-transparent",
            )}
          >
            {payLabel}
          </span>
        </Button>
        <p className="text-muted-foreground text-center text-xs">
          결제 후 주문이 확정돼요
        </p>
      </div>
    </aside>
  );
}
