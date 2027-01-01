import { prisma } from "@haru/db";

import { findFilledClipNames } from "@/features/draft/lib/findFilledClipNames";
import { resolveDraftResumeStep } from "@/features/draft/lib/resolveDraftResumeStep";

import type { CurrentDraft, DraftSavedText } from "@/features/draft/types";

// 유저의 이 템플릿 시안 중 삭제되지 않은 가장 최근 시안을 찾는다.
// 결제 후 소프트 삭제(best-effort)가 실패한 시안이 다시 열리지 않도록 결제 완료 주문이 있는 시안은 제외한다.
export async function findCurrentDraft(
  userId: string,
  templateId: string,
): Promise<CurrentDraft | null> {
  const draft = await prisma.draft.findFirst({
    where: {
      userId,
      templateId,
      deletedAt: null,
      orders: { none: { status: "paid" } },
    },
    orderBy: { updatedAt: "desc" },
    include: {
      template: { select: { elements: true } },
      photos: { select: { name: true } },
      clips: { select: { name: true, trimStatus: true, updatedAt: true } },
    },
  });

  if (!draft) return null;

  return {
    id: draft.id,
    resumeStep: resolveDraftResumeStep({
      lastStep: draft.lastStep,
      templateElements: draft.template.elements,
      texts: draft.texts as DraftSavedText[],
      photoNames: draft.photos.map(({ name }) => name),
      clipNames: findFilledClipNames(draft.clips, new Date()),
    }),
  };
}
