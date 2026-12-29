import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUpdateDraftPhotoCrop } from "./useUpdateDraftPhotoCrop";

import type { ReactNode } from "react";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      children,
    );
  };
}

describe("useUpdateDraftPhotoCrop", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("위치 저장이 실패하면 '위치 저장에 실패했습니다.'로 안내한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(null, { status: 500 }) as Response),
    );
    const { result } = renderHook(() => useUpdateDraftPhotoCrop("draft-1"), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        photoId: "photo-1",
        crop: { x: 0, y: 0, width: 1, height: 1 },
      });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("위치 저장에 실패했습니다.");
  });
});
