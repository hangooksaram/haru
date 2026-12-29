import { afterEach, describe, expect, it, vi } from "vitest";

import { requestApi, requestApiJson } from "./requestApi";

function respondWith(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("requestApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("본문을 JSON으로 보내고 응답 본문을 돌려준다", async () => {
    const fetchMock = respondWith(Response.json({ id: "1" }));

    const data = await requestApiJson<{ id: string }>("/api/x", {
      method: "POST",
      body: { a: 1 },
      errorMessage: "실패",
    });

    expect(data).toEqual({ id: "1" });
    expect(fetchMock).toHaveBeenCalledWith("/api/x", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"a":1}',
    });
  });

  it("실패하면 서버의 문구·상태·에러 코드를 담는다", async () => {
    respondWith(Response.json({ error: "서버", code: "c" }, { status: 409 }));

    await expect(
      requestApi("/api/x", { errorMessage: "실패" }),
    ).rejects.toMatchObject({ message: "서버", status: 409, cause: "c" });
  });

  it("서버가 문구를 내려주지 않으면 기본 문구를 쓴다", async () => {
    respondWith(new Response("<html>", { status: 502 }));

    await expect(
      requestApi("/api/x", { errorMessage: "실패" }),
    ).rejects.toThrow("실패");
  });
});
