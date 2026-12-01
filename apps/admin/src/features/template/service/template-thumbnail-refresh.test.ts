import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@haru/db";

import {
  getCreatomateTemplate,
  requestCreatomateSourceRender,
} from "@/lib/creatomate";
import { uploadThumbnailFile } from "@/features/template/service/thumbnail-storage";
import { waitForCreatomateRender } from "@/features/template/service/wait-for-creatomate-render";

import { refreshTemplateThumbnail } from "./template-thumbnail-refresh";

vi.mock("@haru/db", () => ({
  prisma: { template: { findUnique: vi.fn(), update: vi.fn() } },
}));
vi.mock("@/lib/creatomate", () => ({
  getCreatomateTemplate: vi.fn(),
  requestCreatomateSourceRender: vi.fn(),
}));
vi.mock("@/features/template/service/thumbnail-storage", () => ({
  uploadThumbnailFile: vi.fn(),
}));
vi.mock("@/features/template/service/wait-for-creatomate-render", () => ({
  waitForCreatomateRender: vi.fn(),
}));

const TEMPLATE_ID = "template-1";

beforeEach(() => {
  vi.mocked(prisma.template.findUnique).mockResolvedValue({
    snapshotTime: 3,
  } as never);
  vi.mocked(getCreatomateTemplate).mockResolvedValue({
    id: TEMPLATE_ID,
    name: "템플릿",
    tags: [],
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    source: { width: 1920, height: 1080, duration: 10, elements: [] },
  });
  vi.mocked(requestCreatomateSourceRender).mockResolvedValue({
    id: "render-1",
    status: "planned",
  });
  vi.mocked(waitForCreatomateRender).mockResolvedValue(
    "https://cdn.creatomate.com/renders/render-1.jpg",
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(new Uint8Array([1, 2, 3]))),
  );
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe("refreshTemplateThumbnail", () => {
  it("렌더 결과 이미지를 R2에 저장하고, 저장 경로를 thumbnail_storage_path에 덮어쓴다", async () => {
    await refreshTemplateThumbnail(TEMPLATE_ID);

    const [uploadedPath] = vi.mocked(uploadThumbnailFile).mock.calls[0];
    expect(vi.mocked(prisma.template.update).mock.calls[0][0]).toMatchObject({
      where: { id: TEMPLATE_ID },
      data: { thumbnailStoragePath: uploadedPath },
    });
  });

  it("템플릿마다 썸네일을 R2의 같은 경로에 덮어쓴다", async () => {
    await refreshTemplateThumbnail(TEMPLATE_ID);
    await refreshTemplateThumbnail(TEMPLATE_ID);

    const [first, second] = vi.mocked(uploadThumbnailFile).mock.calls;
    expect(first[0]).toBe(second[0]);
  });

  it("썸네일 갱신에 성공하면 갱신 시각을 thumbnail_updated_at에 기록한다", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));

    const result = await refreshTemplateThumbnail(TEMPLATE_ID);

    vi.useRealTimers();
    expect(result).toEqual({ success: true, id: TEMPLATE_ID });
    expect(vi.mocked(prisma.template.update).mock.calls[0][0]).toMatchObject({
      data: { thumbnailUpdatedAt: new Date("2026-12-01T10:00:00Z") },
    });
  });

  it("렌더에 실패하면 자동 재시도 없이 실패로 응답한다", async () => {
    vi.mocked(waitForCreatomateRender).mockRejectedValue(new Error("실패"));

    const result = await refreshTemplateThumbnail(TEMPLATE_ID);

    expect(result).toMatchObject({ success: false, step: "render" });
    expect(requestCreatomateSourceRender).toHaveBeenCalledTimes(1);
    expect(uploadThumbnailFile).not.toHaveBeenCalled();
    expect(prisma.template.update).not.toHaveBeenCalled();
  });

  it("snapshot_time이 비어 있으면 렌더하지 않고 validate 실패로 응답한다", async () => {
    vi.mocked(prisma.template.findUnique).mockResolvedValue({
      snapshotTime: null,
    } as never);

    const result = await refreshTemplateThumbnail(TEMPLATE_ID);

    expect(result).toMatchObject({ success: false, step: "validate" });
    expect(requestCreatomateSourceRender).not.toHaveBeenCalled();
  });
});
