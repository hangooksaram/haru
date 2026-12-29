"use client";

import { CircleCheck, LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";

import { useOrder } from "@/features/order/hooks/useOrder";
import {
  PaymentFailedError,
  PaymentNotSavedError,
  PaymentUnconfirmedError,
} from "@/features/payment/errors";
import { useFinalizePayment } from "@/features/payment/hooks/useFinalizePayment";
import { buildPaymentLoginPath } from "@/features/payment/lib/buildPaymentLoginPath";
import { PaymentVideoStatus } from "@/features/video/components/PaymentVideoStatus";

import { ClearDraftIdOnPaymentSuccess } from "./ClearDraftIdOnPaymentSuccess";
import { PaymentFailureView } from "./PaymentFailureView";
import { PaymentUnconfirmedView } from "./PaymentUnconfirmedView";

type Props = {
  templateId: string;
  orderId: string;
  paymentKey: string;
  amount: number;
};

export function PaymentFinalize({
  templateId,
  orderId,
  paymentKey,
  amount,
}: Props) {
  const { mutate, isSuccess, error } = useFinalizePayment();
  const { data: order } = useOrder(orderId);
  const hasRequestedRef = useRef(false);

  useEffect(() => {
    // Strict Mode에서 effect가 두 번 돌아도 승인 요청은 한 번만 보낸다.
    if (hasRequestedRef.current) return;
    hasRequestedRef.current = true;

    mutate({ orderId, paymentKey, amount });
  }, [mutate, orderId, paymentKey, amount]);

  const isApproved = error instanceof PaymentNotSavedError;
  if (isApproved || error instanceof PaymentUnconfirmedError) {
    return (
      <PaymentUnconfirmedView
        isApproved={isApproved}
        onRetry={() => mutate({ orderId, paymentKey, amount })}
      />
    );
  }

  if (error instanceof PaymentFailedError) {
    return (
      <PaymentFailureView
        reason={error.reason}
        detail={error.message}
        href={
          error.reason === "unauthenticated"
            ? buildPaymentLoginPath({ templateId, orderId, paymentKey, amount })
            : `/draft/${templateId}/payment`
        }
      />
    );
  }

  if (!isSuccess) {
    return (
      <div className="flex items-center justify-center gap-2 py-20">
        <LoaderCircle
          aria-hidden="true"
          className="text-muted-foreground size-4 animate-spin"
        />
        <p className="text-muted-foreground text-sm">
          결제를 확인하고 있습니다...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-8 py-20 text-center">
      <ClearDraftIdOnPaymentSuccess />
      <div className="flex flex-col items-center gap-3">
        <CircleCheck aria-hidden="true" className="text-success size-12" />
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          결제가 완료되었습니다
        </h1>
        {order && (
          <p className="text-muted-foreground text-sm">
            {order.templateName} · 주문번호 {order.orderNumber}
          </p>
        )}
      </div>
      <PaymentVideoStatus orderId={orderId} />
    </div>
  );
}
