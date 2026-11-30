import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DraftConflictDialog } from "./DraftConflictDialog";

const { replace, useSearchParams } = vi.hoisted(() => ({
  replace: vi.fn(),
  useSearchParams: vi.fn(),
}));
const { setQueryData, invalidateQueries } = vi.hoisted(() => ({
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
}));
const { acknowledge, useDraftConflict, restore } = vi.hoisted(() => ({
  acknowledge: vi.fn(),
  useDraftConflict: vi.fn(),
  restore: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/draft/template-1/payment",
  useSearchParams,
  useRouter: () => ({ replace }),
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => ({ setQueryData, invalidateQueries }),
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({
  useDraftId: () => ({ draftId: "anon-draft" }),
}));
vi.mock("@/features/draft/components/DraftAcknowledgedProvider", () => ({
  useDraftAcknowledged: () => ({ acknowledge }),
}));
vi.mock("@/features/draft/hooks/useDraftConflict", () => ({
  useDraftConflict,
}));
vi.mock("@/features/draft/hooks/useRestoreDraft", () => ({
  useRestoreDraft: () => ({ mutate: restore, isPending: false, error: null }),
}));

const CONFLICT = {
  current: { id: "anon-draft", updatedAt: "2026-11-30T10:00:00.000Z" },
  replaced: { id: "account-draft", updatedAt: "2026-11-01T10:00:00.000Z" },
};

function setup({
  search = "draftConflict=1",
  conflict = CONFLICT,
}: Partial<{ search: string; conflict: unknown }> = {}) {
  useSearchParams.mockReturnValue(new URLSearchParams(search));
  useDraftConflict.mockReturnValue({ data: conflict, isError: false });

  render(<DraftConflictDialog templateId="template-1" />);
}

describe("DraftConflictDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("로그인 후 돌아온 화면이 충돌한 템플릿의 시안 생성 스텝이면 이어갈 시안을 고르는 모달을 띄운다", () => {
    setup();

    expect(
      screen.getByRole("dialog", { name: "어떤 시안으로 이어갈까요?" }),
    ).toBeInTheDocument();
  });

  it("모달은 시안마다 구분 이름과 마지막 수정 시각을 보여준다", () => {
    setup();

    expect(
      screen.getByRole("button", { name: /로그인 전 작성한 시안.*수정/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /계정에 있던 시안.*수정/ }),
    ).toBeInTheDocument();
  });

  it("모달은 닫기 버튼 없이 둘 중 하나를 고르게 한다", () => {
    setup();

    expect(
      screen.queryByRole("button", { name: /close|닫기/i }),
    ).not.toBeInTheDocument();
  });

  it("돌아온 화면의 템플릿에 충돌이 없으면(다른 템플릿의 충돌) 묻지 않고 충돌 표시만 지운다", () => {
    setup({ conflict: null });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/draft/template-1/payment");
  });

  it("로그인 전 작성한 시안을 고르면 복구하지 않고 주소의 충돌 표시를 지워 원래 하던 동작을 이어간다", async () => {
    setup({ search: "orderId=order-1&draftConflict=1" });
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: /로그인 전 작성한 시안/ }),
    );

    expect(restore).not.toHaveBeenCalled();
    expect(acknowledge).toHaveBeenCalledWith("anon-draft");
    expect(replace).toHaveBeenCalledWith(
      "/draft/template-1/payment?orderId=order-1",
    );
  });

  it("계정에 있던 시안을 고르면 그 시안을 복구해 last_step(필수 항목이 빈 단계가 있으면 그 첫 단계)으로 이동한다", async () => {
    restore.mockImplementation((_id, { onSuccess }) =>
      onSuccess({ id: "account-draft", resumeStep: "photos" }),
    );
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /계정에 있던 시안/ }));

    expect(restore).toHaveBeenCalledWith("account-draft", expect.anything());
    expect(replace).toHaveBeenCalledWith("/draft/template-1/photos");
  });
});
