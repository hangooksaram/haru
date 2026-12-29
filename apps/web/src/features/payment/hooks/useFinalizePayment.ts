"use client";

import { useMutation } from "@tanstack/react-query";

import { finalizePaymentAction } from "../actions/finalize-payment-action";
import {
  PaymentFailedError,
  PaymentNotSavedError,
  PaymentUnconfirmedError,
} from "../errors";

type FinalizePaymentVariables = {
  orderId: string;
  paymentKey: string;
  amount: number;
};

export function useFinalizePayment() {
  return useMutation({
    mutationFn: async (variables: FinalizePaymentVariables) => {
      // 액션이 던진 에러(서버 오류, 네트워크 끊김 등)는 승인 여부를 알 수 없는 실패다.
      const result = await finalizePaymentAction(variables).catch(() => {
        throw new PaymentUnconfirmedError();
      });

      if (!result.ok) {
        if (result.reason === "not_saved") throw new PaymentNotSavedError();
        throw new PaymentFailedError(
          result.reason,
          result.reason === "rejected" ? result.message : undefined,
        );
      }

      return result;
    },
  });
}
