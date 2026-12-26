import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";

import type { PocTemplateId } from "../lib/pocTemplates";
import type { TemplateValues } from "../types";

const execFileAsync = promisify(execFile);

const TEMPLATES_DIR = join(process.cwd(), "public/templates");
// @hyperframes/player와 같은 버전을 쓴다.
const HYPERFRAMES_CLI = "hyperframes@0.10.58";

/**
 * 템플릿을 임시 폴더에 복사해 이 컴퓨터에서 MP4로 렌더한다. (PoC 전용)
 * images의 키는 변수 id이며, 해당 변수 값은 복사한 사진 경로로 바뀐다.
 */
export async function renderTemplate(
  templateId: PocTemplateId,
  values: TemplateValues,
  images: Map<string, File>,
  signal: AbortSignal,
) {
  const workDir = await mkdtemp(join(tmpdir(), "haru-poc-"));

  try {
    const projectDir = join(workDir, "template");
    const valuesPath = join(workDir, "values.json");
    const outputPath = join(workDir, "output.mp4");
    const renderValues = { ...values };

    await cp(join(TEMPLATES_DIR, templateId), projectDir, { recursive: true });
    for (const [index, [variableId, file]] of [...images].entries()) {
      const imagePath = `assets/upload-${index}${extname(file.name)}`;
      await writeFile(
        join(projectDir, imagePath),
        Buffer.from(await file.arrayBuffer()),
      );
      renderValues[variableId] = imagePath;
    }
    await writeFile(valuesPath, JSON.stringify(renderValues));

    await execFileAsync(
      "npx",
      [
        "--yes",
        HYPERFRAMES_CLI,
        "render",
        projectDir,
        "--variables-file",
        valuesPath,
        "--output",
        outputPath,
      ],
      {
        signal,
        maxBuffer: 50 * 1024 * 1024,
        env: { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" },
      },
    );

    return await readFile(outputPath);
  } finally {
    // 위에서 직접 만든 임시 폴더만 정리한다.
    await rm(workDir, { recursive: true, force: true });
  }
}
