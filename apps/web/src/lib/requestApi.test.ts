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

  it("실패하면 상태와 에러 코드를 담고, 기본 문구를 쓴다", async () => {
    respondWith(Response.json({ error: "서버", code: "c" }, { status: 409 }));

    await expect(
      requestApi("/api/x", { errorMessage: "실패" }),
    ).rejects.toMatchObject({ message: "실패", status: 409, cause: "c" });
  });

  it("shouldShowServerMessage면 서버 문구를 쓰고, 없으면 기본 문구를 쓴다", async () => {
    const options = { errorMessage: "실패", shouldShowServerMessage: true };

    respondWith(Response.json({ error: "서버" }, { status: 400 }));
    await expect(requestApi("/api/x", options)).rejects.toThrow("서버");

    respondWith(new Response("<html>", { status: 502 }));
    await expect(requestApi("/api/x", options)).rejects.toThrow("실패");
  });
});
