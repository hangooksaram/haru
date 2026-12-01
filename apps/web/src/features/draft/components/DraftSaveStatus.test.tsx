import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DraftSaveStatus } from "./DraftSaveStatus";

describe("DraftSaveStatus", () => {
  it("대기 상태에서는 저장 상태를 표시하지 않는다", () => {
    const { container } = render(<DraftSaveStatus status="idle" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("저장됨이 된 뒤 1초 동안 새 저장이 없으면 저장됨 표시를 숨긴다", () => {
    vi.useFakeTimers();
    render(<DraftSaveStatus status="saved" />);
    const saved = screen.getByText("저장됨");

    act(() => vi.advanceTimersByTime(999));
    expect(saved).not.toHaveAttribute("aria-hidden");

    act(() => vi.advanceTimersByTime(1));
    expect(saved).toHaveAttribute("aria-hidden", "true");
    vi.useRealTimers();
  });

  it("1초 안에 새 저장이 시작되면 저장됨을 숨기지 않고 저장 중을 표시한다", () => {
    vi.useFakeTimers();
    const { rerender } = render(<DraftSaveStatus status="saved" />);
    act(() => vi.advanceTimersByTime(500));

    rerender(<DraftSaveStatus status="saving" />);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText("저장 중…")).not.toHaveAttribute("aria-hidden");

    // 다시 저장됨이 되면 1초를 처음부터 센다.
    rerender(<DraftSaveStatus status="saved" />);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText("저장됨")).not.toHaveAttribute("aria-hidden");
    vi.useRealTimers();
  });

  it("텍스트 저장에 실패하면 다시 시도 버튼을 보여주고, 누르면 다시 저장한다", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<DraftSaveStatus status="error" onRetry={onRetry} />);

    await user.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("사진 저장에 실패하면 실패만 안내하고 다시 시도 버튼은 보여주지 않는다", () => {
    render(<DraftSaveStatus status="error" />);

    expect(screen.getByRole("alert")).toHaveTextContent("저장 실패");
    expect(
      screen.queryByRole("button", { name: "다시 시도" }),
    ).not.toBeInTheDocument();
  });
});
