import { beforeEach, describe, expect, it, vi } from "vitest";

import { showAutosaveIntroOnce } from "./showAutosaveIntroOnce";

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));

vi.mock("sonner", () => ({ toast }));

describe("showAutosaveIntroOnce", () => {
  beforeEach(() => {
    localStorage.clear();
    toast.mockClear();
  });

  it("자동 저장 안내 토스트는 브라우저당 한 번만 띄운다", () => {
    showAutosaveIntroOnce();
    showAutosaveIntroOnce();

    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("입력 내용은 자동 저장돼요");
  });
});
