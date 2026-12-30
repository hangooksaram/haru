import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { runHyperframes } from "./cli";
import { isTemplateFile } from "./isTemplateFile";

import type { TemplateInput } from "../types";

/** 이 컴퓨터에서 MP4로 렌더한다. 과금 없이 결과를 확인하는 개발용이다. */
export async function renderLocally(
  { templateDir, texts, photoUrls }: TemplateInput,
  signal?: AbortSignal,
) {
  const workDir = await mkdtemp(join(tmpdir(), "haru-render-"));

  try {
    const projectDir = join(workDir, "template");
    const valuesPath = join(workDir, "values.json");
    const outputPath = join(workDir, "output.mp4");

    await cp(templateDir, projectDir, {
      recursive: true,
      filter: isTemplateFile,
    });
    await writeFile(valuesPath, JSON.stringify({ ...texts, ...photoUrls }));

    await runHyperframes(
      [
        "render",
        projectDir,
        "--variables-file",
        valuesPath,
        // HeyGen 렌더와 같이, 템플릿에 없는 항목이 오면 실패한다.
        "--strict-variables",
        "--output",
        outputPath,
      ],
      signal,
    );

    return await readFile(outputPath);
  } finally {
    // 위에서 직접 만든 임시 폴더만 정리한다.
    await rm(workDir, { recursive: true, force: true });
  }
}
