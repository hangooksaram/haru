import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DraftBasicInfoStep } from "./DraftBasicInfoStep";

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn() },
}));
const { useRouter } = vi.hoisted(() => ({ useRouter: vi.fn() }));
const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useCreateDraft } = vi.hoisted(() => ({ useCreateDraft: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useUpdateDraftTexts } = vi.hoisted(() => ({
  useUpdateDraftTexts: vi.fn(),
}));
const { useTemplate } = vi.hoisted(() => ({ useTemplate: vi.fn() }));
const { useTemplateTextElements } = vi.hoisted(() => ({
  useTemplateTextElements: vi.fn(),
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
vi.mock("@/features/draft/hooks/useUpdateDraftTexts", () => ({
  useUpdateDraftTexts,
}));
vi.mock("@/features/template/hooks/useTemplate", () => ({ useTemplate }));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements,
}));
vi.mock("@/features/draft/components/DraftPreviewProvider", () => ({
  DraftPreviewBinding: () => null,
}));

function setup({
  draftTexts = [],
  draftId = "draft-1",
}: {
  draftTexts?: { name: string; text: string }[];
  draftId?: string | null;
} = {}) {
  const mutate = vi.fn().mockResolvedValue(undefined);
  const setDraftId = vi.fn();
  const createDraft = vi.fn(
    (
      _templateId: string,
      options: { onSuccess: (data: { id: string }) => void },
    ) => options.onSuccess({ id: "new-draft" }),
  );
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
        maxLength: 10,
      },
    ],
    isLoading: false,
  });

  return { mutate, createDraft, setDraftId, push };
}

describe("DraftBasicInfoStep", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("입력할 때마다(디바운스 후) 서버에 자동 저장한다", async () => {
    const { mutate } = setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);
    await user.type(screen.getByLabelText("상호명"), "철수네 사진관");

    expect(mutate).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(500);

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith({
      draftId: "draft-1",
      texts: [
        { name: "info_shop", text: "철수네 사진관" },
        { name: "caption_1", text: "" },
      ],
    });
  });

  it("같은 시안에 다시 들어오면 서버에 자동 저장된 값을 입력창에 채운다", () => {
    setup({ draftTexts: [{ name: "info_shop", text: "철수네 사진관" }] });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(screen.getByLabelText("상호명")).toHaveValue("철수네 사진관");
  });

  it("복원한 값도 입력 검증(줄바꿈 제거)을 거친다", () => {
    setup({ draftTexts: [{ name: "info_shop", text: "철수네\n사진관" }] });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(screen.getByLabelText("상호명")).toHaveValue("철수네 사진관");
  });

  it("기본정보가 비어 있으면 그 항목만 제외하고 자동 저장한다", async () => {
    const { mutate } = setup({
      draftTexts: [{ name: "info_shop", text: "철수네 사진관" }],
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);
    await user.clear(screen.getByLabelText("상호명"));
    await vi.advanceTimersByTimeAsync(500);

    expect(mutate).toHaveBeenCalledWith({
      draftId: "draft-1",
      texts: [{ name: "caption_1", text: "" }],
    });
  });

  it("공백을 포함해 20자까지만 입력할 수 있다", async () => {
    setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);
    await user.click(screen.getByLabelText("상호명"));
    await user.paste("가나다라 가나다라 가나다라 가나다라 가나다라");

    expect(screen.getByLabelText("상호명")).toHaveValue(
      "가나다라 가나다라 가나다라 가나다라 ",
    );
  });

  it("입력칸을 비워 두고 템플릿의 기본값을 보여주지 않는다", () => {
    setup();

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(screen.queryByPlaceholderText("하루")).not.toBeInTheDocument();
  });

  it("입력하지 않은 기본정보가 있으면 주 버튼 옆에 남은 수를 보여준다", () => {
    setup();

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(screen.getByText("기본정보 1개 남음")).toBeInTheDocument();
  });

  it("기본정보를 모두 입력하지 않으면 다음으로 이동하지 않는다", async () => {
    const { push } = setup();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);
    await user.click(
      screen.getByRole("button", { name: "다음: 사진·클립 올리기" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "기본정보를 모두 입력해 주세요.",
      ),
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("기본정보를 모두 입력하면 저장한 뒤 다음으로 이동하고, 다음 단계를 last_step으로 함께 보낸다", async () => {
    const { push, mutate } = setup({
      draftTexts: [{ name: "info_shop", text: "철수네 사진관" }],
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);
    await user.click(
      screen.getByRole("button", { name: "다음: 사진·클립 올리기" }),
    );

    await waitFor(() => expect(push).toHaveBeenCalledWith("/next"));
    expect(mutate).toHaveBeenCalledWith({
      draftId: "draft-1",
      texts: [
        { name: "info_shop", text: "철수네 사진관" },
        { name: "caption_1", text: "" },
      ],
      lastStep: "photos",
    });
  });

  it("기본정보 스텝에서는 자막 입력을 보여주지 않는다", () => {
    setup();

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(screen.getByLabelText("상호명")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("첫 장면")).not.toBeInTheDocument();
  });

  it("시안이 없으면 화면에 들어올 때 시안을 한 번만 만들고, 만들어질 때까지 입력창을 보여주지 않는다", () => {
    const { createDraft, setDraftId } = setup({ draftId: null });

    const { rerender } = render(
      <DraftBasicInfoStep templateId="template-1" nextHref="/next" />,
    );
    rerender(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(createDraft).toHaveBeenCalledTimes(1);
    expect(createDraft.mock.calls[0][0]).toBe("template-1");
    expect(setDraftId).toHaveBeenCalledWith("new-draft");
    expect(screen.queryByLabelText("상호명")).not.toBeInTheDocument();
  });

  it("시안이 이미 있으면 시안을 만들지 않는다", () => {
    const { createDraft } = setup();

    render(<DraftBasicInfoStep templateId="template-1" nextHref="/next" />);

    expect(createDraft).not.toHaveBeenCalled();
  });

  it("결제 화면에서 수정하러 온 경우 저장한 뒤 결제로 돌아간다", async () => {
    const { push } = setup({
      draftTexts: [{ name: "info_shop", text: "철수네 사진관" }],
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(
      <DraftBasicInfoStep
        templateId="template-1"
        nextHref="/next"
        returnToPayment
      />,
    );
    await user.click(screen.getByRole("button", { name: "결제로 돌아가기" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/draft/template-1/payment"),
    );
  });
});
