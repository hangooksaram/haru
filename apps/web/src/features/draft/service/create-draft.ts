import { Prisma, prisma } from "@haru/db";

import { TemplateNotFoundError } from "@/features/draft/errors";

// 정책: 시안 생성 스텝에 진입하면 그 템플릿의 기존 시안을 돌려주고, 없을 때만 새로 만든다.
export async function createDraft(
  templateId: string,
  userId: string | null,
): Promise<{ id: string; created: boolean }> {
  const template = await prisma.template.findUnique({
    where: { id: templateId },
    select: { id: true },
  });

  if (!template) throw new TemplateNotFoundError(templateId);

  // 소유자가 없는 시안은 템플릿당 1개 제약 대상이 아니다.
  if (!userId) {
    const draft = await prisma.draft.create({
      data: { templateId, userId },
      select: { id: true },
    });
    return { id: draft.id, created: true };
  }

  // 결제 후 소프트 삭제(best-effort)에 실패해 남은 시안이 새 시안 생성을 막지 않도록 먼저 정리한다.
  await prisma.draft.updateMany({
    where: {
      userId,
      templateId,
      deletedAt: null,
      orders: { some: { status: "paid" } },
    },
    data: { deletedAt: new Date() },
  });

  const existing = await findActiveDraftId(userId, templateId);
  if (existing) return { id: existing, created: false };

  try {
    const draft = await prisma.draft.create({
      data: { templateId, userId },
      select: { id: true },
    });
    return { id: draft.id, created: true };
  } catch (error) {
    // 두 탭에서 동시에 만들어 유니크 인덱스에 걸리면 먼저 만들어진 시안을 돌려준다.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const created = await findActiveDraftId(userId, templateId);
      if (created) return { id: created, created: false };
    }
    throw error;
  }
}

async function findActiveDraftId(
  userId: string,
  templateId: string,
): Promise<string | null> {
  const draft = await prisma.draft.findFirst({
    where: { userId, templateId, deletedAt: null },
    select: { id: true },
  });
  return draft?.id ?? null;
}
