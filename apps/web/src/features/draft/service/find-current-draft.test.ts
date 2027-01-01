import { beforeEach, describe, expect, it, vi } from "vitest";

import { findCurrentDraft } from "./find-current-draft";

const { findFirstDraft } = vi.hoisted(() => ({ findFirstDraft: vi.fn() }));

vi.mock("@haru/db", () => ({
  prisma: { draft: { findFirst: findFirstDraft } },
}));
vi.mock("@/features/draft/lib/resolveDraftResumeStep", () => ({
  resolveDraftResumeStep: () => "photos",
}));

describe("findCurrentDraft", () => {
  beforeEach(() => {
    findFirstDraft.mockReset();
  });

  it("결제가 완료된 시안은 이어 쓸 시안에서 제외한다", async () => {
    findFirstDraft.mockResolvedValue(null);

    await findCurrentDraft("user-1", "template-1");

    expect(findFirstDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          orders: { none: { status: "paid" } },
        }),
      }),
    );
  });

  it("기기와 상관없이 유저와 템플릿만으로 서버에 저장된 시안을 찾아 이어 쓰게 한다", async () => {
    findFirstDraft.mockResolvedValue({
      id: "draft-1",
      lastStep: "photos",
      texts: [],
      template: { elements: [] },
      photos: [],
      clips: [],
    });

    const result = await findCurrentDraft("user-1", "template-1");

    expect(findFirstDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-1",
          templateId: "template-1",
        }),
      }),
    );
    expect(result).toEqual({ id: "draft-1", resumeStep: "photos" });
  });
});
