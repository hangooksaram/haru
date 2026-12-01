import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EditingDraftCard } from "./EditingDraftCard";

const { useRouter } = vi.hoisted(() => ({ useRouter: vi.fn() }));
const { useDraftAcknowledged } = vi.hoisted(() => ({
  useDraftAcknowledged: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter }));
vi.mock("@/features/draft/components/DraftAcknowledgedProvider", () => ({
  useDraftAcknowledged,
}));

const draft = {
  id: "draft-1",
  templateId: "template-1",
  templateName: "프로포즈",
  templateThumbnailUrl: null,
  updatedAt: new Date("2026-11-01"),
  resumeStep: "subtitle" as const,
};

function setup() {
  const push = vi.fn();
  const acknowledge = vi.fn();

  useRouter.mockReturnValue({ push });
  useDraftAcknowledged.mockReturnValue({
    acknowledge,
    isAcknowledged: vi.fn(),
  });

  return { push, acknowledge };
}

describe("EditingDraftCard", () => {
  it("카드를 누르면 last_step(필수 항목이 빈 단계가 있으면 그 첫 단계)으로 이동한다", async () => {
    const { push, acknowledge } = setup();
    const user = userEvent.setup();

    render(<EditingDraftCard draft={draft} />);
    await user.click(screen.getByRole("button", { name: /프로포즈/ }));

    expect(acknowledge).toHaveBeenCalledWith("draft-1");
    expect(push).toHaveBeenCalledWith("/draft/template-1/subtitle");
  });
});
