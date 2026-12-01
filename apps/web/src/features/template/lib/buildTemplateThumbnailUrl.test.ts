import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildTemplateThumbnailUrl } from "./buildTemplateThumbnailUrl";

const PATH = "templates/template-1/thumbnail.jpg";

describe("buildTemplateThumbnailUrl", () => {
  beforeEach(() => {
    vi.stubEnv("R2_THUMBNAIL_BASE_URL", "https://images.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("썸네일 URL은 갱신할 때마다 바뀐다", () => {
    const before = buildTemplateThumbnailUrl({
      thumbnailStoragePath: PATH,
      thumbnailUpdatedAt: new Date("2026-12-01T10:00:00Z"),
    });
    const after = buildTemplateThumbnailUrl({
      thumbnailStoragePath: PATH,
      thumbnailUpdatedAt: new Date("2026-12-01T11:00:00Z"),
    });

    expect(before).toBe(
      `https://images.example.com/${PATH}?v=${new Date("2026-12-01T10:00:00Z").getTime()}`,
    );
    expect(after).not.toBe(before);
  });

  it("썸네일이 없는 템플릿의 썸네일 URL은 null이다", () => {
    expect(
      buildTemplateThumbnailUrl({
        thumbnailStoragePath: null,
        thumbnailUpdatedAt: null,
      }),
    ).toBeNull();
  });
});
