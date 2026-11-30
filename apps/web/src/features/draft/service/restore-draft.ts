import { Prisma, prisma } from "@haru/db";

import {
  DraftNotFoundError,
  DraftRestoreConflictError,
} from "@/features/draft/errors";
import { findCurrentDraft } from "@/features/draft/service/find-current-draft";

import type { CurrentDraft } from "@/features/draft/types";

// 정책: 유저가 계정에 있던 시안을 고르면 그 시안을 복구하고 로그인 전 작성한 시안을 소프트 삭제한다.
// 복구할 시안이 요청자의 것이고, 그 시안을 대체한 시안이 요청자의 것이며 삭제되지 않았을 때만 처리한다.
export async function restoreDraft(
  draftId: string,
  currentUserId: string,
): Promise<CurrentDraft> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId },
    select: {
      userId: true,
      templateId: true,
      deletedAt: true,
      replacedByDraftId: true,
      updatedAt: true,
    },
  });

  if (!draft || draft.userId !== currentUserId) {
    throw new DraftNotFoundError(draftId);
  }

  const { replacedByDraftId } = draft;
  if (!draft.deletedAt || !replacedByDraftId) {
    throw new DraftRestoreConflictError(draftId);
  }

  try {
    await prisma.$transaction(async (tx) => {
      const replacing = await tx.draft.findUnique({
        where: { id: replacedByDraftId },
        select: { userId: true, updatedAt: true },
      });
      if (!replacing || replacing.userId !== currentUserId) {
        throw new DraftRestoreConflictError(draftId);
      }

      // 유니크 인덱스 때문에 로그인 전 시안을 먼저 소프트 삭제한 뒤 계정 시안을 복구한다.
      // 조건부 갱신으로 같은 요청이 두 번 처리되지 않게 한다.
      // updatedAt(유저가 마지막으로 수정한 시각)은 원래 값을 유지한다.
      const deleted = await tx.draft.updateMany({
        where: { id: replacedByDraftId, deletedAt: null },
        data: { deletedAt: new Date(), updatedAt: replacing.updatedAt },
      });
      if (deleted.count === 0) throw new DraftRestoreConflictError(draftId);

      const restored = await tx.draft.updateMany({
        where: { id: draftId, replacedByDraftId, deletedAt: { not: null } },
        data: {
          deletedAt: null,
          replacedByDraftId: null,
          updatedAt: draft.updatedAt,
        },
      });
      if (restored.count === 0) throw new DraftRestoreConflictError(draftId);
    });
  } catch (error) {
    // 그 사이 같은 템플릿에 다른 시안이 생겨 유니크 인덱스에 걸린 경우
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new DraftRestoreConflictError(draftId);
    }
    throw error;
  }

  const current = await findCurrentDraft(currentUserId, draft.templateId);
  if (!current) throw new DraftNotFoundError(draftId);

  return current;
}
