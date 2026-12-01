import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDebouncedCallback } from "./useDebouncedCallback";

describe("useDebouncedCallback", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("대기 중인 호출이 있으면 화면을 벗어날 때 즉시 실행한다", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() =>
      useDebouncedCallback(callback, 500),
    );

    result.current.run("하루");
    expect(callback).not.toHaveBeenCalled();

    unmount();

    expect(callback).toHaveBeenCalledWith("하루");
  });
});
