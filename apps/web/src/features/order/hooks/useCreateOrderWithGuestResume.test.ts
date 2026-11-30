import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCreateOrderWithGuestResume } from "./useCreateOrderWithGuestResume";

const { useSearchParams, mutateAsync } = vi.hoisted(() => ({
  useSearchParams: vi.fn(),
  mutateAsync: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams,
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({
  useDraftId: () => ({ draftId: "draft-1", acknowledgeResume: vi.fn() }),
}));
vi.mock("./useCreateOrderFromDraft", () => ({
  useCreateOrderFromDraft: () => ({ mutateAsync, isPending: false }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: () =>
        Promise.resolve({ data: { user: { is_anonymous: false } } }),
    },
  }),
}));

function renderWithSearch(search: string) {
  useSearchParams.mockReturnValue(new URLSearchParams(search));
  sessionStorage.setItem("haru:pendingOrder:template-1", "draft-1");

  return renderHook(() =>
    useCreateOrderWithGuestResume(
      "template-1",
      "/draft/template-1/payment",
      vi.fn(),
    ),
  );
}

describe("useCreateOrderWithGuestResume", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue({ id: "order-1" });
  });

  it("시안 충돌 모달이 떠 있는 동안 결제 대기 주문을 자동으로 진행하지 않는다", async () => {
    renderWithSearch("draftConflict=1");

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("haru:pendingOrder:template-1")).toBe(
      "draft-1",
    );
  });

  it("시안 충돌 표시가 지워지면 결제 대기 주문을 이어서 진행한다", async () => {
    const { rerender } = renderWithSearch("draftConflict=1");

    useSearchParams.mockReturnValue(new URLSearchParams(""));
    rerender();

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith("draft-1"));
  });
});
