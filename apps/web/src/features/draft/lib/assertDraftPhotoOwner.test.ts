import { describe, expect, it } from "vitest";

import { DraftPhotoNotFoundError } from "@/features/draft/errors";

import { assertDraftPhotoOwner } from "./assertDraftPhotoOwner";

describe("assertDraftPhotoOwner", () => {
  it("남의 사진은 없는 사진과 같은 에러로 거부한다", () => {
    expect(() => assertDraftPhotoOwner("photo-1", "user-1", "user-2")).toThrow(
      DraftPhotoNotFoundError,
    );
    expect(() => assertDraftPhotoOwner("photo-1", "user-1", null)).toThrow(
      DraftPhotoNotFoundError,
    );
  });

  it("소유자 본인과 소유자가 없는 시안의 사진은 허용한다", () => {
    expect(() =>
      assertDraftPhotoOwner("photo-1", "user-1", "user-1"),
    ).not.toThrow();
    expect(() => assertDraftPhotoOwner("photo-1", null, null)).not.toThrow();
  });
});
