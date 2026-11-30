import { prisma } from "@haru/db";

import type { DraftConflict } from "@/features/draft/types";

// 로그인 전 작성한 시안(draftId)과, 계정 연결 충돌로 그 시안에 대체되어 보관된 계정 쪽 시안을 돌려준다.
// 시안이 없거나 요청자의 것이 아니거나 보관된 시안이 없으면 null.
export async function getDraftConflict(
  draftId: string,
  currentUserId: string,
): Promise<DraftConflict | null> {
  const current = await prisma.draft.findFirst({
    where: { id: draftId, userId: currentUserId, deletedAt: null },
    select: { id: true, updatedAt: true },
  });
  if (!current) return null;

  const replaced = await prisma.draft.findFirst({
    where: {
      replacedByDraftId: draftId,
      userId: currentUserId,
      deletedAt: { not: null },
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, updatedAt: true },
  });
  if (!replaced) return null;

  return {
    current: { id: current.id, updatedAt: current.updatedAt.toISOString() },
    replaced: { id: replaced.id, updatedAt: replaced.updatedAt.toISOString() },
  };
}
