import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PaymentStep } from "./PaymentStep";

const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useTemplate } = vi.hoisted(() => ({ useTemplate: vi.fn() }));
const { useCreateOrderWithGuestResume } = vi.hoisted(() => ({
  useCreateOrderWithGuestResume: vi.fn(),
}));

vi.mock("@/features/draft/components/TemplateSwitcher", () => ({
  TemplateSwitcher: ({ templateName }: { templateName: string }) => (
    <span>{templateName}</span>
  ),
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({ useDraftId }));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));
const { useRequireBasicInfo } = vi.hoisted(() => ({
  useRequireBasicInfo: vi.fn(),
}));
vi.mock("@/features/draft/hooks/useRequireBasicInfo", () => ({
  useRequireBasicInfo,
}));
vi.mock("@/features/template/hooks/useTemplate", () => ({ useTemplate }));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements: () => ({ data: [] }),
}));
vi.mock("@/features/auth/hooks/useIsAnonymousUser", () => ({
  useIsAnonymousUser: () => false,
}));
vi.mock("@/features/draft/components/DraftVideoPreview", () => ({
  DraftVideoPreview: () => <div data-testid="video-preview" />,
}));
vi.mock("@/features/order/hooks/useCreateOrderWithGuestResume", () => ({
  useCreateOrderWithGuestResume,
}));
const { useVideoRequestValidation } = vi.hoisted(() => ({
  useVideoRequestValidation: vi.fn(),
}));

vi.mock("@/features/video/hooks/useVideoRequestValidation", () => ({
  useVideoRequestValidation,
}));
vi.mock("./PaymentWidget", () => ({
  PaymentWidget: () => <div data-testid="payment-widget" />,
}));

function setup() {
  const handleOrderClick = vi.fn();
  let onCreated: (orderId: string) => void = () => {};
  useCreateOrderWithGuestResume.mockImplementation(
    (_templateId: string, _path: string, callback: typeof onCreated) => {
      onCreated = callback;
      return { handleOrderClick, message: null, isPending: false };
    },
  );
  useDraftId.mockReturnValue({ draftId: "draft-1" });
  useDraft.mockReturnValue({
    data: { id: "draft-1", photos: [], clips: [], texts: [] },
    isLoading: false,
  });
  useTemplate.mockReturnValue({
    data: { id: "template-1", name: "하루 템플릿", price: 10000 },
  });
  useVideoRequestValidation.mockReturnValue({
    data: { passed: true, errors: [] },
    isPending: false,
    isError: false,
  });

  return {
    handleOrderClick,
    createOrder: (orderId: string) => onCreated(orderId),
  };
}

describe("PaymentStep", () => {
  // 기본정보가 비었을 때 보내는 동작은 useRequireBasicInfo.test.ts에서 검증한다.
  it("기본정보를 모두 입력하지 않고 결제 단계에 들어오면 기본정보 단계로 보내도록 확인한다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(useRequireBasicInfo).toHaveBeenCalledWith("template-1");
  });

  it("결제 스텝에서 전체 영상을 미리 볼 수 있다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(screen.getByTestId("video-preview")).toBeInTheDocument();
  });

  it("수정할 항목(템플릿·기본정보·사진·클립·자막)을 골라 해당 단계로 이동한다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(screen.getByRole("link", { name: "템플릿 변경" })).toHaveAttribute(
      "href",
      "/templates",
    );
    expect(screen.getByRole("link", { name: "기본정보 수정" })).toHaveAttribute(
      "href",
      "/draft/template-1/basic-info?return=payment",
    );
    expect(
      screen.getByRole("link", { name: "사진·클립 수정" }),
    ).toHaveAttribute("href", "/draft/template-1/photos?return=payment");
    expect(screen.getByRole("link", { name: "자막 수정" })).toHaveAttribute(
      "href",
      "/draft/template-1/subtitle",
    );
  });

  it("결제 스텝에서 직접 수정하지 않는다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
  });

  it("결제하기를 누르면 주문 생성을 요청하고, 주문 생성 응답을 받은 뒤에만 결제 UI를 모달로 연다", async () => {
    const { handleOrderClick, createOrder } = setup();
    const user = userEvent.setup();

    render(<PaymentStep templateId="template-1" />);

    expect(screen.queryByTestId("payment-widget")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "10,000원 결제하기" }));

    expect(handleOrderClick).toHaveBeenCalled();
    expect(screen.queryByTestId("payment-widget")).not.toBeInTheDocument();

    act(() => createOrder("order-1"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByTestId("payment-widget")).toBeInTheDocument();
  });

  it("입장하면 시안의 영상 요청 내용을 검증한다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(useVideoRequestValidation).toHaveBeenCalledWith("draft-1");
  });

  it("검증 중에는 미리보기 대신 스켈레톤을 보여주고 결제하기를 막는다", () => {
    setup();
    useVideoRequestValidation.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
    });

    const { container } = render(<PaymentStep templateId="template-1" />);

    expect(
      container.querySelector('[data-slot="skeleton"]'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("video-preview")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "10,000원 결제하기" }),
    ).toBeDisabled();
  });

  it("검증에 실패하면 실패 이유(errors)를 그대로 보여준다", () => {
    setup();
    useVideoRequestValidation.mockReturnValue({
      data: { passed: false, errors: ["Title 길이 초과", "색상 값 오류"] },
      isPending: false,
      isError: false,
    });

    render(<PaymentStep templateId="template-1" />);

    expect(screen.getByText("Title 길이 초과")).toBeInTheDocument();
    expect(screen.getByText("색상 값 오류")).toBeInTheDocument();
  });

  it("자르는 중인 클립만 남았으면 결제하기를 막고 준비 중이라고 안내한다", () => {
    setup();
    useVideoRequestValidation.mockReturnValue({
      data: {
        passed: false,
        errors: ["클립 1개를 준비하고 있어요."],
        isWaitingForClips: true,
      },
      isPending: false,
      isError: false,
    });

    render(<PaymentStep templateId="template-1" />);

    expect(
      screen.getByText("클립을 준비하고 있어요. 잠시만 기다려 주세요."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/고쳐야 할 내용이 있어요/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "10,000원 결제하기" }),
    ).toBeDisabled();
  });

  it("결제 페이지는 주문 번호를 보여주지 않는다", () => {
    setup();

    render(<PaymentStep templateId="template-1" />);

    expect(screen.queryByText(/주문번호/)).not.toBeInTheDocument();
  });
});
