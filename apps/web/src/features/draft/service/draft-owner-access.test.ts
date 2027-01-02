import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DraftNotFoundError,
  DraftPhotoNotFoundError,
} from "@/features/draft/errors";

import { deleteDraft } from "./delete-draft";
import { getDraft } from "./get-draft";
import { updateDraftPhotoCrop } from "./update-draft-photo-crop";
import { updateDraftTexts } from "./update-draft-texts";

import type { SupabaseClient } from "@supabase/supabase-js";

const { findDraft, findPhoto, updateDraft, deleteDraftRow, updatePhoto } =
  vi.hoisted(() => ({
    findDraft: vi.fn(),
    findPhoto: vi.fn(),
    updateDraft: vi.fn(),
    deleteDraftRow: vi.fn(),
    updatePhoto: vi.fn(),
  }));

vi.mock("@haru/db", () => ({
  prisma: {
    draft: {
      findUnique: findDraft,
      update: updateDraft,
      delete: deleteDraftRow,
    },
    draftPhoto: { findUnique: findPhoto, update: updatePhoto },
  },
}));
vi.mock("./to-draft-photo", () => ({ toDraftPhoto: vi.fn() }));

const supabase = {} as SupabaseClient;
const crop = { x: 0, y: 0, width: 1, height: 1 };

// DB처럼 조회 조건의 userId가 시안 소유자와 같을 때만 시안을 돌려준다.
function saveDraftOwnedBy(ownerId: string | null) {
  const draft = {
    id: "draft-1",
    userId: ownerId,
    templateId: "template-1",
    status: "editing",
    deletedAt: null,
    lastStep: "basic_info",
    texts: [],
    photos: [],
    clips: [],
    template: { name: "템플릿", elements: [] },
  };

  findDraft.mockImplementation(async ({ where }) =>
    where.userId === ownerId ? draft : null,
  );
  findPhoto.mockImplementation(async ({ where }) =>
    where.draft.userId === ownerId ? { id: "photo-1", draft } : null,
  );
}

describe("시안 소유자 검증", () => {
  beforeEach(() => vi.resetAllMocks());

  it("소유자 본인의 저장·조회·삭제 요청은 허용한다", async () => {
    saveDraftOwnedBy("user-1");

    expect(await getDraft(supabase, "draft-1", "user-1")).not.toBeNull();
    await updateDraftTexts("draft-1", [], "user-1");
    expect(updateDraft).toHaveBeenCalled();
    await updateDraftPhotoCrop(supabase, "photo-1", crop, "user-1");
    expect(updatePhoto).toHaveBeenCalled();
    expect(await deleteDraft(supabase, "draft-1", "user-1")).toBe(true);
  });

  it.each([
    ["남의 시안", "user-1"],
    ["소유자가 없는 시안", null],
  ])("%s은 없는 시안과 똑같이 거부한다", async (_, ownerId) => {
    saveDraftOwnedBy(ownerId);

    expect(await getDraft(supabase, "draft-1", "user-2")).toBeNull();
    await expect(updateDraftTexts("draft-1", [], "user-2")).rejects.toThrow(
      DraftNotFoundError,
    );
    await expect(
      updateDraftPhotoCrop(supabase, "photo-1", crop, "user-2"),
    ).rejects.toThrow(DraftPhotoNotFoundError);
    expect(await deleteDraft(supabase, "draft-1", "user-2")).toBe(false);

    expect(updateDraft).not.toHaveBeenCalled();
    expect(updatePhoto).not.toHaveBeenCalled();
    expect(deleteDraftRow).not.toHaveBeenCalled();
  });

  it("세션이 없는 요청은 소유자가 없는 시안이어도 거부한다", async () => {
    saveDraftOwnedBy(null);

    await expect(getDraft(supabase, "draft-1", null)).rejects.toThrow(
      DraftNotFoundError,
    );
    await expect(updateDraftTexts("draft-1", [], null)).rejects.toThrow(
      DraftNotFoundError,
    );
    await expect(
      updateDraftPhotoCrop(supabase, "photo-1", crop, null),
    ).rejects.toThrow(DraftNotFoundError);
    await expect(deleteDraft(supabase, "draft-1", null)).rejects.toThrow(
      DraftNotFoundError,
    );
  });
});
