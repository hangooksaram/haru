import { describe, expect, it, vi } from "vitest";
import { prisma } from "@haru/db";

import {
  getCreatomateTemplate,
  requestCreatomateSourceRender,
} from "@/lib/creatomate";

import { importOrUpdateTemplate } from "./template-import-or-update";

vi.mock("@haru/db", () => ({
  prisma: { template: { findUnique: vi.fn(), upsert: vi.fn() } },
}));
vi.mock("@/lib/creatomate", () => ({
  getCreatomateTemplate: vi.fn(),
  requestCreatomateSourceRender: vi.fn(),
}));

describe("importOrUpdateTemplate", () => {
  it("가져오기·업데이트는 썸네일을 만들지 않는다", async () => {
    vi.mocked(getCreatomateTemplate).mockResolvedValue({
      id: "template-1",
      name: "템플릿",
      tags: [],
      created_at: "2026-11-01T00:00:00Z",
      updated_at: "2026-11-01T00:00:00Z",
      source: {
        width: 1920,
        height: 1080,
        duration: 10,
        snapshot_time: 3,
        elements: [],
      },
    });

    await importOrUpdateTemplate("template-1");

    const { create, update } = vi.mocked(prisma.template.upsert).mock
      .calls[0][0];
    expect(create).not.toHaveProperty("thumbnailStoragePath");
    expect(create).not.toHaveProperty("thumbnailUpdatedAt");
    expect(update).not.toHaveProperty("thumbnailStoragePath");
    expect(update).not.toHaveProperty("thumbnailUpdatedAt");
    expect(requestCreatomateSourceRender).not.toHaveBeenCalled();
  });
});
