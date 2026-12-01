import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUpdateDraftTexts } from "./useUpdateDraftTexts";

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

function sentText(init: RequestInit | undefined): string {
  const body = JSON.parse(String(init?.body)) as {
    texts: { text: string }[];
  };
  return body.texts[0].text;
}

describe("useUpdateDraftTexts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("같은 시안의 텍스트 저장은 앞 요청이 끝난 뒤에 다음 요청을 보낸다", async () => {
    const { fetchMock, resolveNext } = mockPendingFetch();
    const { result } = renderHook(() => useUpdateDraftTexts("draft-1"), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.mutate({
        draftId: "draft-1",
        texts: [{ type: "기본정보", name: "상호명", text: "홍길" }],
      });
      result.current.mutate({
        draftId: "draft-1",
        texts: [{ type: "기본정보", name: "상호명", text: "홍길동" }],
      });
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);

    act(() => resolveNext());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(sentText(fetchMock.mock.calls[0][1])).toBe("홍길");
    expect(sentText(fetchMock.mock.calls[1][1])).toBe("홍길동");
  });
});
