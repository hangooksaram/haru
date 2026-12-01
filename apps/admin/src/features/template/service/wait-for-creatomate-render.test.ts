import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCreatomateRender } from "@/lib/creatomate";

import { waitForCreatomateRender } from "./wait-for-creatomate-render";

vi.mock("@/lib/creatomate", () => ({ getCreatomateRender: vi.fn() }));

describe("waitForCreatomateRender", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("렌더를 최대 60초 기다리고, 넘기면 실패한다", async () => {
    vi.mocked(getCreatomateRender).mockResolvedValue({
      id: "render-1",
      status: "rendering",
    });

    const result = waitForCreatomateRender("render-1");
    const assertion = expect(result).rejects.toThrow("시간 초과");

    await vi.advanceTimersByTimeAsync(59_000);
    expect(vi.getTimerCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(2_000);
    await assertion;
  });
});
