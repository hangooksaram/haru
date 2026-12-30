import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { findReferenceViolations } from "./findReferenceViolations";

const FILES = ["index.html", "assets/a.jpg", "assets/신랑.jpg", "css/main.css"];

function targetsOf(body: string, css = "", photoDefaults: string[] = []) {
  const { document } = parseHTML(
    `<!doctype html><html><body>${body}</body></html>`,
  );
  return findReferenceViolations(
    document,
    FILES,
    [{ path: "css/main.css", css }],
    photoDefaults,
  ).map(({ target }) => target);
}

describe("파일 참조", () => {
  it("폴더 안에 있는 파일을 참조하면 통과한다", () => {
    expect(
      targetsOf(
        '<img src="assets/a.jpg?v=1"><img src="assets/%EC%8B%A0%EB%9E%91.jpg"><svg><use href="#icon"/></svg><img src="data:image/png;base64,AA">',
        'a{background:url("../assets/a.jpg")}',
        ["assets/a.jpg"],
      ),
    ).toEqual([]);
  });

  it("폴더 안에 없는 파일을 참조하면 거부한다", () => {
    expect(
      targetsOf(
        '<img src="assets/A.jpg"><style>@font-face{src:url(assets/b.woff2)}</style>',
        "a{background:url(assets/a.jpg)}",
        ["assets/none.jpg"],
      ),
    ).toEqual([
      "assets/A.jpg",
      "assets/b.woff2",
      "assets/none.jpg",
      "assets/a.jpg",
    ]);
  });

  it("외부 주소를 참조하면 거부한다", () => {
    expect(
      targetsOf(
        '<script src="https://cdn.example.com/gsap.js"></script><script>const a="https://example.com/a.json",ns="http://www.w3.org/2000/svg"</script>',
        '@import "//fonts.example.com/f.css";',
      ),
    ).toEqual([
      "https://cdn.example.com/gsap.js",
      "https://example.com/a.json",
      "//fonts.example.com/f.css",
    ]);
  });
});
