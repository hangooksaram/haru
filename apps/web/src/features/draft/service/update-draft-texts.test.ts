import { beforeEach, describe, expect, it, vi } from "vitest";

import { InvalidDraftTextError } from "@/features/draft/errors";

import { updateDraftTexts } from "./update-draft-texts";

const { findUniqueDraft, updateDraft } = vi.hoisted(() => ({
  findUniqueDraft: vi.fn(),
  updateDraft: vi.fn(),
}));

vi.mock("@haru/db", () => ({
  prisma: { draft: { findUnique: findUniqueDraft, update: updateDraft } },
}));

describe("updateDraftTexts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    findUniqueDraft.mockResolvedValue({
      id: "draft-1",
      userId: "user-1",
      status: "editing",
      deletedAt: null,
      lastStep: "subtitle",
      template: {
        elements: [
          { id: "caption_1", kind: "caption", label: "첫 자막", maxLength: 3 },
          { id: "info_groom", kind: "info", label: "신랑 이름" },
        ],
      },
    });
  });

  it("자막이 최대 글자 수를 넘으면 저장하지 않고 거부한다", async () => {
    await expect(
      updateDraftTexts(
        "draft-1",
        [{ name: "caption_1", text: "안녕하세" }],
        "user-1",
      ),
    ).rejects.toThrow(InvalidDraftTextError);
    expect(updateDraft).not.toHaveBeenCalled();
  });

  it("글자 수는 공백을 포함해 센다", async () => {
    await expect(
      updateDraftTexts(
        "draft-1",
        [{ name: "caption_1", text: "안 녕 하" }],
        "user-1",
      ),
    ).rejects.toThrow(InvalidDraftTextError);
    expect(updateDraft).not.toHaveBeenCalled();
  });

  it("기본정보가 20자를 넘으면 저장하지 않고 거부한다", async () => {
    await expect(
      updateDraftTexts(
        "draft-1",
        [{ name: "info_groom", text: "가".repeat(21) }],
        "user-1",
      ),
    ).rejects.toThrow(InvalidDraftTextError);
    expect(updateDraft).not.toHaveBeenCalled();
  });

  it("앞뒤 공백을 제거하고 연속된 공백을 하나로 합쳐 저장한다", async () => {
    await updateDraftTexts(
      "draft-1",
      [{ name: "info_groom", text: "  안   녕\u3164\u200b하  " }],
      "user-1",
    );

    expect(updateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          texts: [{ name: "info_groom", text: "안 녕 하" }],
        }),
      }),
    );
  });

  it("최대 글자 수 이내면 저장한다", async () => {
    await updateDraftTexts(
      "draft-1",
      [{ name: "caption_1", text: "안녕하" }],
      "user-1",
    );

    expect(updateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          texts: [{ name: "caption_1", text: "안녕하" }],
        }),
      }),
    );
  });
});
