"use server";

import { OrderNotFoundError } from "@/features/order/errors";
import { createServerClient } from "@/lib/supabase/server";

import {
  PaymentAmountMismatchError,
  PaymentNotSavedError,
  TossPaymentConfirmError,
} from "../errors";
import { finalizePayment } from "../service/finalize-payment";

type FinalizePaymentInput = {
  orderId: string;
  paymentKey: string;
  amount: number;
};

type FinalizePaymentResult =
  | { ok: true; orderId: string }
  // 승인은 됐지만 저장하지 못했다. 돈은 빠져나갔으므로 실패로 보여주면 안 된다.
  | { ok: false; reason: "not_saved" }
  | { ok: false; reason: "unauthenticated" | "invalid_order" }
  | { ok: false; reason: "rejected"; message: string };

export async function finalizePaymentAction(
  input: FinalizePaymentInput,
): Promise<FinalizePaymentResult> {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user || data.user.is_anonymous) {
    return { ok: false, reason: "unauthenticated" };
  }

  try {
    await finalizePayment({
      ...input,
      supabase,
      currentUserId: data.user.id,
    });

    return { ok: true, orderId: input.orderId };
  } catch (error) {
    if (error instanceof PaymentNotSavedError) {
      return { ok: false, reason: "not_saved" };
    }

    // 토스 승인 에러만 토스 메시지를 그대로 보여준다.
    if (error instanceof TossPaymentConfirmError) {
      return { ok: false, reason: "rejected", message: error.message };
    }

    if (
      error instanceof OrderNotFoundError ||
      error instanceof PaymentAmountMismatchError
    ) {
      return { ok: false, reason: "invalid_order" };
    }

    throw error;
  }
}
