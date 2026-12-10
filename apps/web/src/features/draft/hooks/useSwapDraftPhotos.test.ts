import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useReplaceDraftPhoto } from "./useReplaceDraftPhoto";
import { useSwapDraftPhotos } from "./useSwapDraftPhotos";

import type { ReactNode } from "react";

const { processPhotoFile } = vi.hoisted(() => ({
  processPhotoFile: vi.fn(async (file: File) => ({
    file,
    isBlurryWarning: false,
  })),
}));

vi.mock("@/features/draft/lib/processPhotoFile", () => ({ processPhotoFile }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));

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

// 응답 시점을 직접 정해, 앞 요청이 끝나기 전의 상태를 만든다.
function mockPendingFetch() {
  const resolvers: (() => void)[] = [];
  const fetchMock = vi.fn(
    (_url: string, _init?: RequestInit) =>
      new Promise<Response>((resolve) => {
        resolvers.push(() => resolve({ ok: true } as Response));
      }),
  );
  vi.stubGlobal("fetch", fetchMock);

  return { fetchMock, resolveNext: () => resolvers.shift()?.() };
}

describe("사진 저장 순서", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("같은 시안의 사진 순서 변경이 끝난 뒤에 사진 교체 요청을 보낸다", async () => {
    const { fetchMock, resolveNext } = mockPendingFetch();
    const { result } = renderHook(
      () => ({
        swap: useSwapDraftPhotos("draft-1"),
        replace: useReplaceDraftPhoto("draft-1"),
      }),
      { wrapper: createWrapper() },
    );
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });

    act(() => {
      result.current.swap.mutate({ from: "1", to: "2" });
      result.current.replace.mutate({ photoId: "photo-1", file, ratio: 1 });
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(processPhotoFile).not.toHaveBeenCalled();

    act(() => resolveNext());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/drafts/draft-1/photos/swap");
    expect(fetchMock.mock.calls[1][0]).toBe(
      "/api/drafts/draft-1/photos/photo-1/upload-url",
    );
  });
});
