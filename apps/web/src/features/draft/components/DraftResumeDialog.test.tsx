import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DraftResumeDialog } from "./DraftResumeDialog";

const { usePathname, useSearchParams, push } = vi.hoisted(() => ({
  usePathname: vi.fn(),
  useSearchParams: vi.fn(),
  push: vi.fn(),
}));
const { useQueryClient } = vi.hoisted(() => ({ useQueryClient: vi.fn() }));
const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useDeleteDraft } = vi.hoisted(() => ({ useDeleteDraft: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname,
  useSearchParams,
  useRouter: () => ({ push }),
}));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient,
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({
  useDraftId,
}));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));
vi.mock("@/features/draft/hooks/useDeleteDraft", () => ({ useDeleteDraft }));

const TITLE = "작성 중이던 시안이 있어요";

function setup({
  draftId = "draft-1",
  draft = {
    id: "draft-1",
    templateId: "template-1",
    resumeStep: "photos",
    texts: [{ name: "신랑", text: "홍길동" }],
  },
  isFreshlyCreated = false,
  pathname = "/draft/template-1/photos",
  search = "",
  mutate = vi.fn(),
  isPending = false,
  error = null,
}: Partial<{
  draftId: string | null;
  draft: unknown;
  isFreshlyCreated: boolean;
  pathname: string;
  search: string;
  mutate: ReturnType<typeof vi.fn>;
  isPending: boolean;
  error: Error | null;
}> = {}) {
  const clearDraftId = vi.fn();
  const removeQueries = vi.fn();
  const acknowledgeResume = vi.fn();
  push.mockReset();

  usePathname.mockReturnValue(pathname);
  useSearchParams.mockReturnValue(new URLSearchParams(search));
  useQueryClient.mockReturnValue({ removeQueries });
  useDraftId.mockReturnValue({
    draftId,
    clearDraftId,
    isFreshlyCreated,
    acknowledgeResume,
  });
  useDraft.mockReturnValue({ data: draft });
  useDeleteDraft.mockReturnValue({ mutate, isPending, error });

  return { clearDraftId, removeQueries, mutate, acknowledgeResume };
}

describe("DraftResumeDialog", () => {
  it("이어할 시안이 있으면 선택 모달을 보여준다", () => {
    setup();

    render(<DraftResumeDialog />);

    expect(screen.getByText(TITLE)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "이어서 작성" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "새로 시작" }),
    ).toBeInTheDocument();
  });

  it("저장된 시안이 없으면 모달을 보여주지 않는다", () => {
    setup({ draftId: null, draft: undefined });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("이번 방문에서 막 새로 만든 시안이면 모달을 보여주지 않는다", () => {
    setup({ isFreshlyCreated: true });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("결제 단계에서는 모달을 보여주지 않는다", () => {
    setup({ pathname: "/draft/template-1/payment" });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("결제 페이지에서 수정으로 진입하면 모달을 보여주지 않고 확인 처리한다", () => {
    const { acknowledgeResume } = setup({ search: "return=payment" });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
    expect(acknowledgeResume).toHaveBeenCalled();
  });

  it("충돌 선택 모달이 떠 있는 동안(주소에 충돌 표시가 있는 동안) 모달을 보여주지 않는다", () => {
    setup({ search: "draftConflict=1" });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("'이어서 작성'을 선택하면 그 시안의 last_step(필수 항목이 빈 단계가 있으면 그 첫 단계)으로 이동한다", async () => {
    setup({
      pathname: "/draft/template-1/basic-info",
      draft: {
        id: "draft-1",
        templateId: "template-1",
        resumeStep: "subtitle",
        texts: [{ name: "신랑", text: "홍길동" }],
      },
    });
    const user = userEvent.setup();

    render(<DraftResumeDialog />);
    await user.click(screen.getByRole("button", { name: "이어서 작성" }));

    expect(push).toHaveBeenCalledWith("/draft/template-1/subtitle");
  });

  it("이동할 단계에 이미 있으면 이동하지 않는다", async () => {
    setup({ pathname: "/draft/template-1/photos" });
    const user = userEvent.setup();

    render(<DraftResumeDialog />);
    await user.click(screen.getByRole("button", { name: "이어서 작성" }));

    expect(push).not.toHaveBeenCalled();
  });

  it("입력된 텍스트가 없는 시안이면 모달을 보여주지 않는다", () => {
    setup({ draft: { id: "draft-1", texts: [] } });

    render(<DraftResumeDialog />);

    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it("'이어서 작성'을 선택하면 acknowledgeResume을 호출한다", async () => {
    const { acknowledgeResume } = setup();
    const user = userEvent.setup();

    render(<DraftResumeDialog />);
    await user.click(screen.getByRole("button", { name: "이어서 작성" }));

    expect(acknowledgeResume).toHaveBeenCalled();
  });

  it("'새로 시작'을 선택하면 시안을 삭제하고 캐시를 정리한다", async () => {
    const mutate = vi.fn(
      (_draftId: string, options?: { onSuccess?: () => void }) =>
        options?.onSuccess?.(),
    );
    const { clearDraftId, removeQueries } = setup({ mutate });
    const user = userEvent.setup();

    render(<DraftResumeDialog />);
    await user.click(screen.getByRole("button", { name: "새로 시작" }));

    expect(mutate).toHaveBeenCalledWith("draft-1", expect.anything());
    expect(removeQueries).toHaveBeenCalledWith({
      queryKey: ["draft", "draft-1"],
    });
    expect(clearDraftId).toHaveBeenCalled();
  });

  it("삭제가 실패하면 에러 메시지를 보여주고 모달을 유지한다", () => {
    setup({ error: new Error("실패") });

    render(<DraftResumeDialog />);

    expect(
      screen.getByText("시안을 삭제하지 못했습니다. 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByText(TITLE)).toBeInTheDocument();
  });
});
