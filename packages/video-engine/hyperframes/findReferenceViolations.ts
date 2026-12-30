import { posix } from "node:path";

import type { TemplateViolation } from "../types";

type Reference = { url: string; baseDir: string };

const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const EMBEDDED_URL = /^(?:data|blob):|^#/i;
const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')]*))\s*\)/gi;
const CSS_IMPORT = /@import\s+(?:"([^"]*)"|'([^']*)')/gi;
// 스크립트 안의 문자열로 적은 외부 주소. SVG를 만들 때 쓰는 이름(w3.org)은 요청하지 않으므로 제외한다.
const SCRIPT_URL =
  /["'`]((?:https?:)?\/\/(?!www\.w3\.org\/)[a-z0-9][^"'`\s]*)/gi;

function findCssUrls(css: string) {
  const source = css.replace(CSS_COMMENT, "");
  return [...source.matchAll(CSS_URL), ...source.matchAll(CSS_IMPORT)].map(
    ([, double, single, bare]) => (double ?? single ?? bare ?? "").trim(),
  );
}

function findHtmlUrls(document: Document) {
  const fromAttributes = ["src", "poster", "data-composition-src"].flatMap(
    (attribute) =>
      [...document.querySelectorAll(`[${attribute}]`)].map((element) =>
        element.getAttribute(attribute),
      ),
  );
  const fromLinks = [...document.querySelectorAll("link, image, use")].map(
    (element) =>
      element.getAttribute("href") ?? element.getAttribute("xlink:href"),
  );
  const fromSrcsets = [...document.querySelectorAll("[srcset]")].flatMap(
    (element) =>
      (element.getAttribute("srcset") ?? "")
        .split(",")
        .map((candidate) => candidate.trim().split(/\s+/)[0]),
  );
  const fromStyles = [
    ...[...document.querySelectorAll("style")].map(
      ({ textContent }) => textContent,
    ),
    ...[...document.querySelectorAll("[style]")].map((element) =>
      element.getAttribute("style"),
    ),
  ].flatMap((css) => findCssUrls(css ?? ""));
  const fromScripts = [...document.querySelectorAll("script:not([src])")]
    .flatMap(({ textContent }) => [...(textContent ?? "").matchAll(SCRIPT_URL)])
    .map(([, url]) => url);

  return [
    ...fromAttributes,
    ...fromLinks,
    ...fromSrcsets,
    ...fromStyles,
    ...fromScripts,
  ].filter((url): url is string => Boolean(url));
}

function toFilePath({ url, baseDir }: Reference) {
  const path = url.replace(/[?#].*$/, "");
  try {
    return posix.join(baseDir, decodeURIComponent(path));
  } catch {
    return posix.join(baseDir, path);
  }
}

/**
 * 참조한 파일이 폴더 안에 모두 있고 외부 주소가 없는지 확인한다.
 * macOS는 대소문자나 한글 자모가 달라도 파일을 열어 주지만 R2와 HeyGen은 그렇지 않아,
 * 파일을 열어 보지 않고 이름이 정확히 같은지 비교한다.
 */
export function findReferenceViolations(
  document: Document,
  files: string[],
  cssFiles: { path: string; css: string }[],
  photoDefaults: string[],
): TemplateViolation[] {
  const references: Reference[] = [
    ...[...findHtmlUrls(document), ...photoDefaults].map((url) => ({
      url,
      baseDir: "",
    })),
    ...cssFiles.flatMap(({ path, css }) =>
      findCssUrls(css).map((url) => ({ url, baseDir: posix.dirname(path) })),
    ),
  ];
  const fileSet = new Set(files);
  const reasons = new Map<string, string>();

  for (const reference of references) {
    const { url } = reference;
    if (!url || EMBEDDED_URL.test(url)) continue;

    if (EXTERNAL_URL.test(url)) {
      reasons.set(url, "외부 주소를 참조합니다. 파일로 넣어야 합니다.");
    } else if (!fileSet.has(toFilePath(reference))) {
      reasons.set(url, "참조한 파일이 폴더 안에 없습니다.");
    }
  }
  return [...reasons].map(([target, reason]) => ({ target, reason }));
}
