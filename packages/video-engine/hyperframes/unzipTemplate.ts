import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { strToU8, unzipSync } from "fflate";

import { isTemplateFile } from "./isTemplateFile";

const utf8 = new TextDecoder("utf-8", { fatal: true });

/** zip 안의 파일 이름을 읽는다. */
function decodeName(name: string) {
  let decoded = name;
  // macOS가 만든 zip은 이름이 UTF-8이라는 표시가 없어, 한글이 깨진 채로 읽힌다.
  if (/^[\u0000-\u00ff]*$/.test(name)) {
    try {
      decoded = utf8.decode(strToU8(name, true));
    } catch {
      decoded = name;
    }
  }
  // macOS는 한글을 자모로 풀어 저장하므로 HTML에 적은 이름과 같은 형태로 합친다.
  return decoded.normalize("NFC");
}

function isIncluded(path: string) {
  return (
    !path.endsWith("/") &&
    path
      .split("/")
      .every((segment) => segment !== "__MACOSX" && isTemplateFile(segment))
  );
}

/** 폴더째 압축한 zip이면 바깥 폴더 이름을 뺀다. */
function removeWrapperDir(paths: string[]) {
  const wrapper = paths[0]?.split("/")[0];
  const isWrapped =
    wrapper !== undefined &&
    paths.every((path) => path.startsWith(`${wrapper}/`));
  return (path: string) => (isWrapped ? path.slice(wrapper.length + 1) : path);
}

/**
 * 템플릿 zip을 폴더에 푼다. zip이 아니거나 경로가 올바르지 않으면 throw한다.
 * 폴더 밖을 가리키는 ..도 숨김 파일처럼 걸러져 targetDir 밖에는 쓰지 않는다.
 */
export async function unzipTemplate(zip: Uint8Array, targetDir: string) {
  const files = Object.entries(unzipSync(zip))
    .map(([name, data]) => ({ path: decodeName(name), data }))
    .filter(({ path }) => isIncluded(path));
  const toTemplatePath = removeWrapperDir(files.map(({ path }) => path));

  for (const { path } of files) {
    if (path.startsWith("/") || path.includes("\\")) {
      throw new Error(`zip 안의 파일 경로가 올바르지 않습니다: ${path}`);
    }
  }
  await mkdir(targetDir, { recursive: true });
  for (const { path, data } of files) {
    const filePath = join(targetDir, toTemplatePath(path));
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
  }
}
