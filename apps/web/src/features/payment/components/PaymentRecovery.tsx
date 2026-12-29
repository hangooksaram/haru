"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { recoverPaymentsAction } from "../actions/recover-payments-action";

// 페이지를 그리는 중에 DB를 바꾸지 않도록, 화면이 열린 뒤 별도 요청으로 복구한다.
export function PaymentRecovery() {
  const router = useRouter();
  const hasRequestedRef = useRef(false);

  useEffect(() => {
    if (hasRequestedRef.current) return;
    hasRequestedRef.current = true;

    recoverPaymentsAction()
      .then((recoveredCount) => {
        if (recoveredCount > 0) router.refresh();
      })
      // 실패해도 결제는 pending으로 남아 다음에 들어올 때 다시 시도된다.
      .catch((error: unknown) => {
        console.error("[PaymentRecovery] failed", error);
      });
  }, [router]);

  return null;
}
