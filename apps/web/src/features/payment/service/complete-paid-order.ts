import { prisma } from "@haru/db";

import { startVideoRender } from "@/features/video/service/start-video-render";

import { PaymentNotSavedError } from "../errors";

import type { SupabaseClient } from "@supabase/supabase-js";

type CompletePaidOrderParams = {
  // 호출자의 세션 클라이언트. 영상 제작 요청 시 주문 사진 서명 URL 발급에 쓴다.
  supabase: SupabaseClient;
  orderId: string;
  draftId: string;
  paymentKey: string;
  amount: number;
  paidAt: Date;
};

// 토스 승인이 확인된 결제를 DB에 반영하고 영상 제작을 시작한다.
export async function completePaidOrder({
  supabase,
  orderId,
  draftId,
  paymentKey,
  amount,
  paidAt,
}: CompletePaidOrderParams): Promise<void> {
  const isConfirmedByThisRequest = await savePaidOrder({
    orderId,
    paymentKey,
    amount,
    paidAt,
  });

  await softDeleteDraft(draftId);

  // 이 요청이 결제를 확정한 경우에만 제작을 요청해 같은 주문에 제작이 두 번 요청되지 않게 한다.
  if (isConfirmedByThisRequest) {
    await startVideoRenderSafely(supabase, orderId);
  }
}

type SavePaidOrderParams = {
  orderId: string;
  paymentKey: string;
  amount: number;
  paidAt: Date;
};

// 결제 확정 사실(payments, orders.status)은 반드시 기록되어야 하므로 시안
// 소프트삭제와 분리된 트랜잭션으로 처리한다. 소프트삭제가 실패해도 결제 확정
// 자체는 실패시키지 않는다 (아래 softDeleteDraft에서 best-effort로 재시도).
// 이 요청이 결제를 확정했으면 true, 다른 요청이 먼저 확정했으면 false를 돌려준다.
async function savePaidOrder({
  orderId,
  paymentKey,
  amount,
  paidAt,
}: SavePaidOrderParams): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: { not: "paid" } },
        data: { status: "paid" },
      });
      if (count === 0) return false;

      await tx.payment.update({
        where: { orderId },
        data: { status: "paid", pgTransactionId: paymentKey, amount, paidAt },
      });

      return true;
    });
  } catch (error) {
    console.error("[completePaidOrder] payment save failed", orderId, error);
    throw new PaymentNotSavedError(orderId);
  }
}

// 제작 요청이 실패해도 결제 확정은 실패시키지 않는다. 실패 내용은 videos row에 남는다.
async function startVideoRenderSafely(
  supabase: SupabaseClient,
  orderId: string,
): Promise<void> {
  try {
    await startVideoRender(supabase, orderId);
  } catch (error) {
    console.error(
      "[completePaidOrder] video render request failed",
      orderId,
      error,
    );
  }
}

// 정책: 승인에 성공하면 해당 주문의 시안을 소프트 삭제한다. (주문:시안 = 1:1)
// best-effort: 결제 확정과 분리되어 있으므로 실패해도 삼키고, 다음 확인 요청에서
// deletedAt이 비어 있으면 다시 시도된다.
export async function softDeleteDraft(draftId: string): Promise<void> {
  try {
    const result = await prisma.draft.updateMany({
      where: { id: draftId, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (result.count === 0) {
      console.error(
        "[completePaidOrder] draft soft-delete matched 0 rows",
        draftId,
      );
    }
  } catch (error) {
    console.error(
      "[completePaidOrder] draft soft-delete failed",
      draftId,
      error,
    );
  }
}
