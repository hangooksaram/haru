import { prisma } from "@haru/db";

import { planAnonymousDraftMerge } from "@/features/auth/lib/planAnonymousDraftMerge";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

// 익명 유저의 데이터(시안)를 기존 계정으로 옮기고 익명 유저를 삭제한다.
// 같은 템플릿의 시안이 양쪽에 있으면(충돌) 계정 쪽 시안을 보관하고 hasDraftConflict를 true로 돌려준다.
export async function mergeAnonymousAccount(
  anonUserId: string,
  newUserId: string,
): Promise<{ hasDraftConflict: boolean }> {
  const hasDraftConflict = await prisma.$transaction(async (tx) => {
    const anonymousDrafts = await tx.draft.findMany({
      where: { userId: anonUserId, deletedAt: null },
      select: { id: true, templateId: true, updatedAt: true },
    });
    const accountDrafts = await tx.draft.findMany({
      where: {
        userId: newUserId,
        deletedAt: null,
        templateId: { in: anonymousDrafts.map(({ templateId }) => templateId) },
      },
      select: {
        id: true,
        templateId: true,
        updatedAt: true,
        orders: { where: { status: "paid" }, select: { id: true }, take: 1 },
      },
    });

    const plan = planAnonymousDraftMerge(
      anonymousDrafts,
      accountDrafts.map(({ id, templateId, orders }) => ({
        id,
        templateId,
        isPaid: orders.length > 0,
      })),
    );

    // 이전으로 updatedAt(유저가 마지막으로 수정한 시각)이 바뀌지 않도록 원래 값을 그대로 쓴다.
    const updatedAtById = new Map(
      [...anonymousDrafts, ...accountDrafts].map(({ id, updatedAt }) => [
        id,
        updatedAt,
      ]),
    );
    const now = new Date();

    // 유니크 인덱스 때문에 계정 쪽 시안을 먼저 소프트 삭제한 뒤 로그인 전 시안을 옮긴다.
    for (const draftId of plan.paidDraftIdsToDelete) {
      await tx.draft.update({
        where: { id: draftId },
        data: { deletedAt: now, updatedAt: updatedAtById.get(draftId) },
      });
    }
    for (const { draftId, replacedByDraftId } of plan.archives) {
      await tx.draft.update({
        where: { id: draftId },
        data: {
          deletedAt: now,
          replacedByDraftId,
          updatedAt: updatedAtById.get(draftId),
        },
      });
    }
    for (const { id, updatedAt } of anonymousDrafts) {
      await tx.draft.update({
        where: { id },
        data: { userId: newUserId, updatedAt },
      });
    }
    // 이미 삭제된 시안도 기존처럼 계정으로 옮긴다.
    await tx.draft.updateMany({
      where: { userId: anonUserId },
      data: { userId: newUserId },
    });

    return plan.archives.length > 0;
  });

  await getSupabaseAdminClient().auth.admin.deleteUser(anonUserId);

  return { hasDraftConflict };
}
