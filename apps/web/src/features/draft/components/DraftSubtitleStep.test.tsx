import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DraftSubtitleStep } from "./DraftSubtitleStep";

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn() },
}));
const { useRouter } = vi.hoisted(() => ({ useRouter: vi.fn() }));
const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useCreateDraft } = vi.hoisted(() => ({ useCreateDraft: vi.fn() }));
const { useRequireBasicInfo } = vi.hoisted(() => ({
  useRequireBasicInfo: vi.fn(),
}));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useUpdateDraftTexts } = vi.hoisted(() => ({
  useUpdateDraftTexts: vi.fn(),
}));
const { useTemplate } = vi.hoisted(() => ({ useTemplate: vi.fn() }));
const { useTemplateTextElements } = vi.hoisted(() => ({
  useTemplateTextElements: vi.fn(),
}));
const { useDraftPreviewContext } = vi.hoisted(() => ({
  useDraftPreviewContext: vi.fn(),
}));

vi.mock("@/features/draft/components/TemplateSwitcher", () => ({
  TemplateSwitcher: ({ templateName }: { templateName: string }) => (
    <span>{templateName}</span>
  ),
}));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/features/draft/lib/showAutosaveIntroOnce", () => ({
  showAutosaveIntroOnce: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter }));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({ useDraftId }));
vi.mock("@/features/draft/hooks/useCreateDraft", () => ({ useCreateDraft }));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));
vi.mock("@/features/draft/hooks/useRequireBasicInfo", () => ({
  useRequireBasicInfo,
}));
vi.mock("@/features/draft/hooks/useUpdateDraftTexts", () => ({
  useUpdateDraftTexts,
}));
vi.mock("@/features/template/hooks/useTemplate", () => ({ useTemplate }));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements,
}));
vi.mock("@/features/draft/components/DraftPreviewProvider", () => ({
  useDraftPreviewContext,
  DraftPreviewBinding: () => null,
}));

function setup({
  draftTexts = [],
  activeElementName = null,
  draftId = "draft-1",
}: {
  draftTexts?: { name: string; text: string }[];
  activeElementName?: string | null;
  draftId?: string | null;
} = {}) {
  const mutate = vi.fn().mockResolvedValue(undefined);
  const createDraft = vi.fn();
  const setDraftId = vi.fn();
  const selectElement = vi.fn();
  const push = vi.fn();

  useRouter.mockReturnValue({ push });
  useDraftId.mockReturnValue({ draftId, setDraftId });
  useCreateDraft.mockReturnValue({ mutate: createDraft });
  useDraft.mockReturnValue(
    draftId
      ? { data: { id: draftId, texts: draftTexts }, isLoading: false }
      : { data: undefined, isLoading: false },
  );
  useUpdateDraftTexts.mockReturnValue({ mutateAsync: mutate });
  useTemplate.mockReturnValue({
    data: { id: "template-1", name: "하루 템플릿" },
  });
  useTemplateTextElements.mockReturnValue({
    data: [
      {
        id: "info_shop",
        kind: "info",
        label: "상호명",
        defaultValue: "하루",
      },
      {
        id: "caption_1",
        kind: "caption",
        label: "첫 자막",
        defaultValue: "첫 장면",
        maxLength: 5,
      },
    ],
    isLoading: false,
  });
  useDraftPreviewContext.mockReturnValue({
    containerRef: { current: null },
    isLoading: false,
    isBuffering: false,
    error: null,
    activeElementName,
    selectElement,
  });

  return { mutate, createDraft, setDraftId, selectElement, push };
}

describe("DraftSubtitleStep", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("기본정보 완료 여부를 확인한다", () => {
    setup();

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);

    expect(useRequireBasicInfo).toHaveBeenCalledWith("template-1");
  });

  it("자막 스텝에서는 기본정보 입력을 보여주지 않는다", () => {
    setup();

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);

    expect(screen.getByPlaceholderText("첫 장면")).toBeInTheDocument();
    expect(screen.queryByLabelText("상호명")).not.toBeInTheDocument();
  });

  it("입력할 때마다(디바운스 후) 서버에 자동 저장한다", async () => {
    const { mutate } = setup({
      draftTexts: [{ name: "info_shop", text: "철수네 사진관" }],
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await user.type(screen.getByPlaceholderText("첫 장면"), "안녕");
    await vi.advanceTimersByTimeAsync(500);

    expect(mutate).toHaveBeenCalledWith({
      draftId: "draft-1",
      texts: [
        { name: "info_shop", text: "철수네 사진관" },
        { name: "caption_1", text: "안녕" },
      ],
    });
  });

  it("입력하지 않은 자막은 기본 문구가 적용된다는 안내 문구를 보여준다", () => {
    setup();

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);

    expect(screen.getByText("기본 문구가 적용").closest("p")).toHaveTextContent(
      "입력하지 않은 자막은 기본 문구가 적용됩니다",
    );
  });

  it("최대 글자 수에 도달하면 더 입력할 수 없다", async () => {
    setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await user.type(screen.getByPlaceholderText("첫 장면"), "가나다라마바");

    expect(screen.getByPlaceholderText("첫 장면")).toHaveValue("가나다라마");
  });

  it("붙여넣기로 최대 글자 수를 넘으면 넘는 부분을 잘라낸다", async () => {
    setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await user.click(screen.getByPlaceholderText("첫 장면"));
    await user.paste("안녕하세요 반가워요");

    expect(screen.getByPlaceholderText("첫 장면")).toHaveValue("안녕하세요");
  });

  it("자막 입력창에 현재 글자 수와 최대 글자 수를 보여준다", async () => {
    setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    expect(screen.getByText("0/5")).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("첫 장면"), "안 녕");

    // 글자 수는 공백을 포함해 센다.
    expect(screen.getByText("3/5")).toBeInTheDocument();
  });

  it("시안이 없으면 시안을 만들지 않고 입력창도 보여주지 않는다", async () => {
    const { createDraft, mutate } = setup({ draftId: null });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await vi.advanceTimersByTimeAsync(1000);

    expect(createDraft).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
    expect(screen.queryByPlaceholderText("첫 장면")).not.toBeInTheDocument();
  });

  it("자막 입력칸에 포커스하면 미리보기를 해당 요소 위치로 이동시킨다", async () => {
    const { selectElement } = setup({ activeElementName: "기타" });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    selectElement.mockClear();
    await user.click(screen.getByPlaceholderText("첫 장면"));

    expect(selectElement).toHaveBeenCalledWith("caption_1");
  });

  it("입력칸에서 포커스가 빠져도 다른 요소를 선택하기 전까지 선택 표시를 유지한다", async () => {
    setup({ activeElementName: "caption_1" });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    const input = screen.getByPlaceholderText("첫 장면");
    await user.click(input);
    await user.tab();

    expect(input).not.toHaveFocus();
    expect(input.closest("[data-selected]")).not.toBeNull();
  });

  it("자막을 선택해도 입력 줄에 다른 요소를 더하지 않는다", () => {
    setup({ activeElementName: "기타" });
    const { rerender } = render(
      <DraftSubtitleStep templateId="template-1" prevHref="/prev" />,
    );
    const row = () =>
      screen.getByPlaceholderText("첫 장면").parentElement!.parentElement!;
    const unselectedCount = row().querySelectorAll("*").length;

    setup({ activeElementName: "caption_1" });
    rerender(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);

    expect(row()).toHaveAttribute("data-selected");
    expect(row().querySelectorAll("*").length).toBe(unselectedCount);
  });

  it("선택 표시에 아이콘·뱃지·문구를 쓰지 않는다", () => {
    setup({ activeElementName: "caption_1" });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    const row = screen
      .getByPlaceholderText("첫 장면")
      .closest("[data-selected]")!;

    expect(row.querySelector("svg")).toBeNull();
    expect(row.textContent).toBe("0/5");
  });

  it("자막은 비어 있어도 주문을 만들지 않고 결제 단계로 이동할 수 있다", async () => {
    const { push } = setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await user.click(screen.getByRole("button", { name: "다음: 결제" }));

    expect(toast.error).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/draft/template-1/payment"),
    );
  });

  it("다음 버튼으로 결제 단계로 넘어가면 결제 단계를 last_step으로 함께 보낸다", async () => {
    const { push, mutate } = setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftSubtitleStep templateId="template-1" prevHref="/prev" />);
    await user.click(screen.getByRole("button", { name: "다음: 결제" }));

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(mutate).toHaveBeenLastCalledWith(
      expect.objectContaining({ lastStep: "payment" }),
    );
  });
});
