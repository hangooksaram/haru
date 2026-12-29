"use client";

import { useEffect, useState } from "react";
import { ANONYMOUS, loadTossPayments } from "@tosspayments/tosspayments-sdk";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useCurrentUserId } from "@/features/auth/hooks/useCurrentUserId";
import { useOrder } from "@/features/order/hooks/useOrder";

import type { TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk";

const WIDGET_LOAD_ERROR_MESSAGE =
  "결제 화면을 불러오지 못했습니다. 새로고침해 주세요.";

type Props = {
  orderId: string;
  templateId: string;
};

export function PaymentWidget({ orderId, templateId }: Props) {
  const userId = useCurrentUserId();
  const { data: order } = useOrder(orderId);
  const [widgets, setWidgets] = useState<TossPaymentsWidgets | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    if (userId === undefined || !order) return;

    const price = order.price;
    let isCancelled = false;

    async function initialize() {
      const tossPayments = await loadTossPayments(
        process.env.NEXT_PUBLIC_TOSS_PAYMENTS_CLIENT_KEY!,
      );
      const widgetsInstance = tossPayments.widgets({
        customerKey: userId ?? ANONYMOUS,
      });

      await widgetsInstance.setAmount({ value: price, currency: "KRW" });
      await widgetsInstance.renderPaymentMethods({
        selector: "#payment-method",
      });
      await widgetsInstance.renderAgreement({ selector: "#agreement" });

      if (!isCancelled) setWidgets(widgetsInstance);
    }

    initialize().catch((error: unknown) => {
      console.error("[PaymentWidget] initialize failed", error);
      if (!isCancelled) toast.error(WIDGET_LOAD_ERROR_MESSAGE);
    });

    return () => {
      isCancelled = true;
    };
  }, [userId, order]);

  async function handlePayment() {
    if (!widgets || !order) return;

    setIsRequesting(true);
    try {
      await widgets.requestPayment({
        orderId,
        orderName: order.templateName,
        successUrl: `${window.location.origin}/draft/${templateId}/payment/success`,
        failUrl: `${window.location.origin}/draft/${templateId}/payment/fail`,
      });
    } catch {
      setIsRequesting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div id="payment-method" />
      <div id="agreement" />
      <Button
        variant="brand"
        size="lg"
        className="text-base"
        onClick={handlePayment}
        disabled={!widgets || isRequesting}
      >
        결제하기
      </Button>
    </div>
  );
}
