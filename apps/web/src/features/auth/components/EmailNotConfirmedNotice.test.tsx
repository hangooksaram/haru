import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EmailNotConfirmedNotice } from "./EmailNotConfirmedNotice";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

describe("EmailNotConfirmedNotice", () => {
  it("인증 코드 받기를 눌렀는데 60초 재발송 제한으로 거부되면 코드 입력 화면으로 이동한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error:
              "요청이 많아 잠시 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.",
          }),
          { status: 429 },
        ),
      ),
    );
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <EmailNotConfirmedNotice email="a@test.com" />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("button", { name: "인증 코드 받기" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/verify-email?email=a%40test.com"),
    );
  });
});
