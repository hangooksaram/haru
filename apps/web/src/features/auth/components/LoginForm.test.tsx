import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "./LoginForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("LoginForm", () => {
  it("인증을 완료하지 않은 유저가 로그인하면 인증 미완료 안내와 인증 코드 받기 버튼을 노출한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: "이메일 인증이 아직 끝나지 않았어요.",
            code: "email_not_confirmed",
          }),
          { status: 403 },
        ),
      ),
    );
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoginForm />
      </QueryClientProvider>,
    );

    await user.type(screen.getByLabelText("이메일"), "a@test.com");
    await user.type(screen.getByLabelText("비밀번호"), "password1!");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(
      await screen.findByText("이메일 인증이 아직 끝나지 않았어요"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "인증 코드 받기" }),
    ).toBeInTheDocument();
  });
});
