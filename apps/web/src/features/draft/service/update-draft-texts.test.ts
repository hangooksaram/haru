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
          {
            type: "자막",
            name: "자막_01*3",
            label: "자막 01",
            text: "",
            maxLength: 3,
          },
        ],
      },
    });
  });

  it("자막이 최대 글자 수를 넘으면 저장하지 않고 거부한다", async () => {
    await expect(
      updateDraftTexts(
        "draft-1",
        [{ type: "자막", name: "자막_01*3", text: "안녕하세" }],
        "user-1",
      ),
    ).rejects.toThrow(InvalidDraftTextError);
    expect(updateDraft).not.toHaveBeenCalled();
  });

  it("글자 수는 공백을 빼고 센다", async () => {
    await updateDraftTexts(
      "draft-1",
      [{ type: "자막", name: "자막_01*3", text: "안 녕 하" }],
      "user-1",
    );

    expect(updateDraft).toHaveBeenCalled();
  });

  it("앞뒤 공백을 제거하고 연속된 공백을 하나로 합쳐 저장한다", async () => {
    await updateDraftTexts(
      "draft-1",
      [{ type: "자막", name: "자막_01*3", text: "  안   녕\u3164\u200b하  " }],
      "user-1",
    );

    expect(updateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          texts: [{ name: "자막_01*3", text: "안 녕 하" }],
        }),
      }),
    );
  });

  it("최대 글자 수 이내면 저장한다", async () => {
    await updateDraftTexts(
      "draft-1",
      [{ type: "자막", name: "자막_01*3", text: "안녕하" }],
      "user-1",
    );

    expect(updateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          texts: [{ name: "자막_01*3", text: "안녕하" }],
        }),
      }),
    );
  });
});
