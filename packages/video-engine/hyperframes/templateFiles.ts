import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { isTemplateFile } from "./isTemplateFile";

/** 템플릿 폴더 안의 파일 경로를 모두 돌려준다. 경로는 폴더 기준이고 /로 구분한다. */
export async function listTemplateFiles(
  dir: string,
  parentPath = "",
): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const paths = await Promise.all(
    entries
      .filter(({ name }) => isTemplateFile(name))
      .map(async (entry) => {
        const path = parentPath + entry.name;
        return entry.isDirectory()
          ? listTemplateFiles(join(dir, entry.name), `${path}/`)
          : [path];
      }),
  );
  return paths.flat();
}
