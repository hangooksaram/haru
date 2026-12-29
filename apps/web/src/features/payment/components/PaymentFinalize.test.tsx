import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PaymentFinalize } from "./PaymentFinalize";

const { finalizePaymentAction } = vi.hoisted(() => ({
  finalizePaymentAction: vi.fn(),
}));

vi.mock("../actions/finalize-payment-action", () => ({
  finalizePaymentAction,
}));
vi.mock("@/features/order/hooks/useOrder", () => ({
  useOrder: () => ({ data: undefined }),
}));
vi.mock("@/features/video/components/PaymentVideoStatus", () => ({
  PaymentVideoStatus: () => null,
}));
vi.mock("./ClearDraftIdOnPaymentSuccess", () => ({
  ClearDraftIdOnPaymentSuccess: () => null,
}));

function renderFinalize() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PaymentFinalize
        templateId="template-1"
        orderId="order-1"
        paymentKey="payment-key-1"
        amount={10000}
      />
    </QueryClientProvider>,
  );
}

describe("결제 확인 실패 화면", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(cleanup);

  it("승인 여부를 알 수 없으면 새 결제로 보내지 않고 같은 결제를 다시 확인한다", async () => {
    finalizePaymentAction
      .mockRejectedValueOnce(new Error("server"))
      .mockResolvedValueOnce({ ok: true, orderId: "order-1" });
    renderFinalize();

    const retryButton = await screen.findByRole("button", {
      name: "다시 확인하기",
    });
    expect(screen.queryByRole("link", { name: "다시 결제하기" })).toBeNull();
    fireEvent.click(retryButton);

    await screen.findByText("결제가 완료되었습니다");
    expect(finalizePaymentAction).toHaveBeenCalledTimes(2);
    expect(finalizePaymentAction.mock.calls[1][0]).toEqual(
      finalizePaymentAction.mock.calls[0][0],
    );
  });

  it("승인은 됐지만 저장하지 못했으면 결제 완료로 안내하고 새 결제로 보내지 않는다", async () => {
    finalizePaymentAction.mockResolvedValue({ ok: false, reason: "not_saved" });
    renderFinalize();

    await screen.findByText("결제가 완료되었습니다");
    expect(screen.getByText(/다시 결제하지 마세요/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: "다시 결제하기" })).toBeNull();
  });

  it("승인이 거절되면 결제 화면으로 돌아가 다시 결제할 수 있다", async () => {
    finalizePaymentAction.mockResolvedValue({
      ok: false,
      reason: "rejected",
      message: "한도 초과",
    });
    renderFinalize();

    const link = await screen.findByRole("link", { name: "다시 결제하기" });
    expect(link.getAttribute("href")).toBe("/draft/template-1/payment");
    expect(screen.getByText(/한도 초과/)).toBeTruthy();
  });

  it("로그인이 풀렸으면 로그인 뒤 같은 결제를 다시 확인하러 돌아온다", async () => {
    finalizePaymentAction.mockResolvedValue({
      ok: false,
      reason: "unauthenticated",
    });
    renderFinalize();

    const link = await screen.findByRole("link", { name: "로그인하기" });
    const next = new URL(link.getAttribute("href")!, "http://localhost");
    expect(next.searchParams.get("next")).toBe(
      "/draft/template-1/payment/success?orderId=order-1&paymentKey=payment-key-1&amount=10000",
    );
  });
});
