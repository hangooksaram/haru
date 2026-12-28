import { beforeEach, describe, expect, it, vi } from "vitest";

import { restoreDraft } from "./restore-draft";

const { findUniqueDraft, txFindUniqueDraft, txUpdateManyDrafts } = vi.hoisted(
  () => ({
    findUniqueDraft: vi.fn(),
    txFindUniqueDraft: vi.fn(),
    txUpdateManyDrafts: vi.fn(),
  }),
);
const { findCurrentDraft } = vi.hoisted(() => ({ findCurrentDraft: vi.fn() }));

vi.mock("@haru/db", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
  prisma: {
    draft: { findUnique: findUniqueDraft },
    $transaction: (
      callback: (tx: {
        draft: { findUnique: unknown; updateMany: unknown };
      }) => Promise<unknown>,
    ) =>
      callback({
        draft: {
          findUnique: txFindUniqueDraft,
          updateMany: txUpdateManyDrafts,
        },
      }),
  },
}));
vi.mock("@/features/draft/service/find-current-draft", () => ({
  findCurrentDraft,
}));

const ACCOUNT_UPDATED_AT = new Date("2026-11-01T00:00:00Z");
const ANON_UPDATED_AT = new Date("2026-11-30T00:00:00Z");

describe("restoreDraft", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    findUniqueDraft.mockResolvedValue({
      userId: "user-1",
      templateId: "template-1",
      deletedAt: new Date(),
      replacedByDraftId: "anon-draft",
      updatedAt: ACCOUNT_UPDATED_AT,
    });
    txFindUniqueDraft.mockResolvedValue({
      userId: "user-1",
      updatedAt: ANON_UPDATED_AT,
    });
    txUpdateManyDrafts.mockResolvedValue({ count: 1 });
    findCurrentDraft.mockResolvedValue({
      id: "account-draft",
      resumeStep: "photos",
    });
  });

  it("계정에 있던 시안을 고르면 로그인 전 작성한 시안을 소프트 삭제하고 그 시안을 복구한다", async () => {
    const result = await restoreDraft("account-draft", "user-1");

    expect(txUpdateManyDrafts).toHaveBeenNthCalledWith(1, {
      where: { id: "anon-draft", deletedAt: null },
      data: { deletedAt: expect.any(Date), updatedAt: ANON_UPDATED_AT },
    });
    expect(txUpdateManyDrafts).toHaveBeenNthCalledWith(2, {
      where: {
        id: "account-draft",
        replacedByDraftId: "anon-draft",
        deletedAt: { not: null },
      },
      data: {
        deletedAt: null,
        replacedByDraftId: null,
        updatedAt: ACCOUNT_UPDATED_AT,
      },
    });
    expect(result).toEqual({ id: "account-draft", resumeStep: "photos" });
  });
});
