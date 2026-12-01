import { describe, expect, it } from "vitest";

import { canRefreshThumbnail } from "./canRefreshThumbnail";

describe("canRefreshThumbnail", () => {
  it("snapshot_time이 비어 있는 템플릿은 썸네일 갱신 버튼을 비활성화한다", () => {
    expect(canRefreshThumbnail({ snapshotTime: null, isPending: false })).toBe(
      false,
    );
  });

  it("요청 중인 행은 썸네일 갱신 버튼을 비활성화한다", () => {
    expect(canRefreshThumbnail({ snapshotTime: 3, isPending: true })).toBe(
      false,
    );
  });
});
