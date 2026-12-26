import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { zipSync } from "fflate";

import { isTemplateFile } from "./isTemplateFile";

async function readTemplateFiles(
  dir: string,
  zipPath = "",
): Promise<[string, Uint8Array][]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter(({ name }) => isTemplateFile(name))
      .map(async (entry): Promise<[string, Uint8Array][]> => {
        const path = join(dir, entry.name);
        const entryZipPath = zipPath + entry.name;

        if (entry.isDirectory()) {
          return readTemplateFiles(path, `${entryZipPath}/`);
        }
        return [[entryZipPath, new Uint8Array(await readFile(path))]];
      }),
  );
  return files.flat();
}

/** 템플릿 폴더를 index.html이 맨 위에 오는 zip으로 묶는다. */
export async function zipTemplate(templateDir: string) {
  return zipSync(Object.fromEntries(await readTemplateFiles(templateDir)));
}
