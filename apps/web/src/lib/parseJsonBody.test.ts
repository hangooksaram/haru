import { describe, expect, it } from "vitest";
import { z } from "zod";

import { InvalidRequestBodyError, parseJsonBody } from "./parseJsonBody";

const SCHEMA = z.object({ name: z.string() });

function requestWith(body: string) {
  return new Request("http://localhost", { method: "POST", body });
}

describe("parseJsonBody", () => {
  it("형식이 맞으면 검증된 값만 돌려준다", async () => {
    const request = requestWith('{"name":"하루","extra":1}');

    expect(await parseJsonBody(request, SCHEMA, "오류")).toEqual({
      name: "하루",
    });
  });

  it.each([
    ["JSON이 아닌 본문", "{"],
    ["빈 본문", ""],
    ["형식이 다른 본문", '{"name":1}'],
  ])("%s이면 400 에러를 던진다", async (_, body) => {
    const error = await parseJsonBody(
      requestWith(body),
      SCHEMA,
      "name이 필요합니다.",
    ).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(InvalidRequestBodyError);
    expect(error).toMatchObject({
      status: 400,
      publicMessage: "name이 필요합니다.",
    });
  });
});
