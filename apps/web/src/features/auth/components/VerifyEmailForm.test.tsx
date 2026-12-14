import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { VerifyEmailForm } from "./VerifyEmailForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// input-otp가 내부에서 쓰는 API인데 jsdom에는 없다.
document.elementFromPoint = () => null;

function stubVerifyResponse(body: { error: string; code: string }) {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(body), { status: 400 })),
  );
}

async function submitCode(code: string) {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VerifyEmailForm email="a@test.com" isPendingResignup={false} />
    </QueryClientProvider>,
  );

  await user.type(screen.getByRole("textbox"), code);
  await user.click(screen.getByRole("button", { name: "인증하고 시작하기" }));
}

describe("VerifyEmailForm", () => {
  it("틀린 코드를 입력하면 코드 불일치 안내를 노출한다", async () => {
    stubVerifyResponse({
      error: "코드가 일치하지 않아요. 메일의 코드를 다시 확인해 주세요.",
      code: "code_mismatch",
    });

    await submitCode("000000");

    expect(
      await screen.findByText(
        "코드가 일치하지 않아요. 메일의 코드를 다시 확인해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "새 코드 받기" }),
    ).not.toBeInTheDocument();
  });

  it("만료된 코드를 입력하면 만료 안내와 새 코드 받기 버튼을 노출한다", async () => {
    stubVerifyResponse({
      error: "인증 코드가 만료됐어요. 새 코드를 받아 주세요.",
      code: "code_expired",
    });

    await submitCode("123456");

    expect(
      await screen.findByText("인증 코드가 만료됐어요. 새 코드를 받아 주세요."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "새 코드 받기" }),
    ).toBeInTheDocument();
  });
});
