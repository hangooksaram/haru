import { beforeEach, describe, expect, it, vi } from "vitest";

import { VideoRenderNotAllowedError } from "@/features/video/errors";

import { startVideoRender } from "./start-video-render";

import type { SupabaseClient } from "@supabase/supabase-js";

const { findOrder, findVideo, createVideo, updateVideo } = vi.hoisted(() => ({
  findOrder: vi.fn(),
  findVideo: vi.fn(),
  createVideo: vi.fn(),
  updateVideo: vi.fn(),
}));
const { requestCreatomateDryRun } = vi.hoisted(() => ({
  requestCreatomateDryRun: vi.fn(),
}));
const { requestCreatomateRender } = vi.hoisted(() => ({
  requestCreatomateRender: vi.fn(),
}));

vi.mock("@haru/db", () => {
  const prisma = {
    order: { findUnique: findOrder },
    video: { findFirst: findVideo, create: createVideo, update: updateVideo },
    $queryRaw: vi.fn(),
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };
  return { prisma };
});
vi.mock("@/features/video/service/build-video-modifications", () => ({
  buildVideoModifications: vi.fn().mockResolvedValue({ "Title-1": "안녕" }),
}));
vi.mock("@/features/video/service/creatomate-dry-run", () => ({
  requestCreatomateDryRun,
}));
vi.mock("@/features/video/service/creatomate-render", () => ({
  requestCreatomateRender,
}));

const supabase = {} as SupabaseClient;

function mockOrder(status: string) {
  findOrder.mockResolvedValue({
    id: "order-1",
    status,
    templateId: "template-1",
    texts: [{ name: "Title-1", text: "안녕" }],
    photos: [],
  });
}

describe("startVideoRender", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("APP_URL", "https://haru.test");
    vi.stubEnv("CREATOMATE_WEBHOOK_SECRET", "secret");
    findVideo.mockResolvedValue(null);
    createVideo.mockResolvedValue({ id: "video-1" });
  });

  it("결제완료가 아닌 주문은 영상 제작을 시작하지 않는다", async () => {
    mockOrder("pending_payment");

    await expect(startVideoRender(supabase, "order-1")).rejects.toThrow(
      VideoRenderNotAllowedError,
    );
    expect(createVideo).not.toHaveBeenCalled();
    expect(requestCreatomateRender).not.toHaveBeenCalled();
  });

  it("이미 제작을 요청한 주문이면 다시 제작하지 않는다", async () => {
    mockOrder("paid");
    findVideo.mockResolvedValue({ id: "video-0" });

    await startVideoRender(supabase, "order-1");

    expect(createVideo).not.toHaveBeenCalled();
    expect(requestCreatomateRender).not.toHaveBeenCalled();
  });

  it("제작을 요청할 때 다시 검증하고, 통과하지 못하면 제작을 요청하지 않고 실패로 남긴다", async () => {
    mockOrder("paid");
    requestCreatomateDryRun.mockResolvedValue({
      valid: false,
      errors: ["Title-1 too long"],
      warnings: [],
      source: {},
    });

    await startVideoRender(supabase, "order-1");

    expect(requestCreatomateDryRun).toHaveBeenCalledWith("template-1", {
      "Title-1": "안녕",
    });
    expect(requestCreatomateRender).not.toHaveBeenCalled();
    expect(updateVideo).toHaveBeenCalledWith({
      where: { id: "video-1" },
      data: expect.objectContaining({
        status: "failed",
        errorMessage: "Title-1 too long",
      }),
    });
  });

  it("검증을 통과하면 제작을 요청하고 렌더 ID를 저장한다", async () => {
    mockOrder("paid");
    requestCreatomateDryRun.mockResolvedValue({
      valid: true,
      errors: [],
      warnings: [],
      source: {},
    });
    requestCreatomateRender.mockResolvedValue({
      id: "render-1",
      status: "planned",
    });

    await startVideoRender(supabase, "order-1");

    expect(requestCreatomateRender).toHaveBeenCalledWith(
      expect.objectContaining({
        templateId: "template-1",
        metadata: "video-1",
        webhookUrl: "https://haru.test/api/webhooks/creatomate?token=secret",
      }),
    );
    expect(updateVideo).toHaveBeenCalledWith({
      where: { id: "video-1" },
      data: { renderId: "render-1" },
    });
  });
});
