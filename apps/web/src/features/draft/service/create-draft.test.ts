import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDraft } from "./create-draft";

const { findTemplate, findFirstDraft, createDraftRow, updateManyDrafts } =
  vi.hoisted(() => ({
    findTemplate: vi.fn(),
    findFirstDraft: vi.fn(),
    createDraftRow: vi.fn(),
    updateManyDrafts: vi.fn(),
  }));

vi.mock("@haru/db", () => {
  class PrismaClientKnownRequestError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }

  return {
    Prisma: { PrismaClientKnownRequestError },
    prisma: {
      template: { findUnique: findTemplate },
      draft: {
        findFirst: findFirstDraft,
        create: createDraftRow,
        updateMany: updateManyDrafts,
      },
    },
  };
});

describe("createDraft", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    findTemplate.mockResolvedValue({ id: "template-1" });
    updateManyDrafts.mockResolvedValue({ count: 0 });
  });

  it("그 템플릿의 기존 시안이 있으면 새로 만들지 않고 기존 시안을 돌려준다", async () => {
    findFirstDraft.mockResolvedValue({ id: "draft-1" });

    const result = await createDraft("template-1", "user-1");

    expect(result).toEqual({ id: "draft-1", created: false });
    expect(createDraftRow).not.toHaveBeenCalled();
  });

  it("그 템플릿의 기존 시안이 없을 때만 새로 만든다", async () => {
    findFirstDraft.mockResolvedValue(null);
    createDraftRow.mockResolvedValue({ id: "draft-new" });

    const result = await createDraft("template-1", "user-1");

    expect(result).toEqual({ id: "draft-new", created: true });
  });

  it("동시에 만들어 템플릿당 시안 1개 제약에 걸리면 먼저 만들어진 시안을 돌려준다", async () => {
    const { Prisma } = await import("@haru/db");
    findFirstDraft
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "draft-other-tab" });
    createDraftRow.mockRejectedValue(
      new (
        Prisma.PrismaClientKnownRequestError as unknown as new (
          code: string,
        ) => Error
      )("P2002"),
    );

    const result = await createDraft("template-1", "user-1");

    expect(result).toEqual({ id: "draft-other-tab", created: false });
  });

  it("결제가 완료됐는데 삭제되지 않은 시안은 이어 쓸 시안에서 제외하도록 소프트 삭제한다", async () => {
    findFirstDraft.mockResolvedValue(null);
    createDraftRow.mockResolvedValue({ id: "draft-new" });

    await createDraft("template-1", "user-1");

    expect(updateManyDrafts).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        templateId: "template-1",
        deletedAt: null,
        orders: { some: { status: "paid" } },
      },
      data: { deletedAt: expect.any(Date) },
    });
    expect(updateManyDrafts.mock.invocationCallOrder[0]).toBeLessThan(
      findFirstDraft.mock.invocationCallOrder[0],
    );
  });
});
