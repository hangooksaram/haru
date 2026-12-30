import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { zipSync } from "fflate";

import { listTemplateFiles } from "./templateFiles";

/** 템플릿 폴더를 index.html이 맨 위에 오는 zip으로 묶는다. */
export async function zipTemplate(templateDir: string) {
  const files = await Promise.all(
    (await listTemplateFiles(templateDir)).map(
      async (path): Promise<[string, Uint8Array]> => [
        path,
        new Uint8Array(await readFile(join(templateDir, path))),
      ],
    ),
  );
  return zipSync(Object.fromEntries(files));
}
