import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { findFieldTime } from "./findFieldTime";

const { document } = parseHTML(`<!doctype html>
<html data-composition-variables='[
  {"id":"caption_3","time":9.8},
  {"id":"couple_2","time":21}
]'><body>
  <main data-composition-id="main" data-start="0" data-duration="40">
    <section data-start="10" data-duration="4"><p data-var-text="caption_1"></p></section>
    <section data-start="20" data-duration="6">
      <p data-var-text="caption_1"></p>
      <img data-var-src="couple_1"><img data-var-src="couple_2">
    </section>
    <p data-var-text="caption_4"></p>
  </main>
  <div hidden>
    <span data-var-text="caption_2"></span><span data-var-text="caption_3"></span>
  </div>
</body></html>`);

describe("findFieldTime", () => {
  it("항목이 나오는 장면의 시점을 돌려준다", () => {
    expect(findFieldTime(document, "couple_1")).toBe(23);
  });

  it("여러 장면에 나오면 첫 장면의 시점을 돌려준다", () => {
    expect(findFieldTime(document, "caption_1")).toBe(12);
  });

  it("선언에 time이 있으면 그 시점을 돌려준다", () => {
    expect(findFieldTime(document, "caption_3")).toBe(9.8);
    expect(findFieldTime(document, "couple_2")).toBe(21);
  });

  it("장면 안에 없고 time도 없는 항목은 null이다", () => {
    expect(findFieldTime(document, "caption_2")).toBeNull();
  });

  it("최상위 요소는 장면으로 보지 않는다", () => {
    expect(findFieldTime(document, "caption_4")).toBeNull();
  });
});
