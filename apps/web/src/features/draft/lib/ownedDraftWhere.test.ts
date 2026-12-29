import { describe, expect, it } from "vitest";

import { DraftNotFoundError } from "@/features/draft/errors";

import { ownedDraftWhere } from "./ownedDraftWhere";

describe("ownedDraftWhere", () => {
  it("요청자 본인의 삭제되지 않은 시안만 조회하는 조건을 만든다", () => {
    expect(ownedDraftWhere("user-1")).toEqual({
      userId: "user-1",
      deletedAt: null,
    });
  });

  it("세션이 없으면 소유자가 없는 시안이 조회되지 않도록 거부한다", () => {
    expect(() => ownedDraftWhere(null)).toThrow(DraftNotFoundError);
  });
});
