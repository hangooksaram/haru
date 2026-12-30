import "server-only";

import { randomUUID } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { TemplateDetails } from "@haru/video-engine/types";

// 검사한 파일을 등록할 때까지 이 컴퓨터의 임시 폴더에 둔다. 검사에 실패해도 고쳐서 다시 검사할 수 있게 남긴다.
// 등록할 때 파일을 다시 받지 않아야 검사한 파일과 등록하는 파일이 달라지지 않는다.
const ROOT_DIR = join(tmpdir(), "haru-admin-templates");
const KEEP_MS = 24 * 60 * 60 * 1000;
const CHECK_ID_PATTERN = /^[0-9a-f-]{36}$/;

function getPaths(checkId: string) {
  // 요청으로 받은 값이 경로가 되므로 임시 폴더 밖을 가리킬 수 없게 형식을 확인한다.
  if (!CHECK_ID_PATTERN.test(checkId)) {
    throw new Error(`올바르지 않은 검사 id입니다: ${checkId}`);
  }
  const dir = join(ROOT_DIR, checkId);
  return {
    dir,
    filesDir: join(dir, "files"),
    zipPath: join(dir, "template.zip"),
    detailsPath: join(dir, "details.json"),
  };
}

// 등록하지 않고 하루가 지난 파일을 지운다.
async function removeOldCheckDirs() {
  for (const name of await readdir(/* turbopackIgnore: true */ ROOT_DIR).catch(
    () => [],
  )) {
    const dir = join(ROOT_DIR, name);
    const { mtimeMs } = await stat(/* turbopackIgnore: true */ dir);
    if (Date.now() - mtimeMs > KEEP_MS) {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

export async function createCheckDir() {
  await removeOldCheckDirs().catch((error: unknown) =>
    console.error("[템플릿 검사] 오래된 임시 파일 삭제 실패", error),
  );
  const checkId = randomUUID();
  const { dir, filesDir } = getPaths(checkId);
  await mkdir(dir, { recursive: true });
  return { checkId, filesDir };
}

// 고칠 파일이 있는 폴더를 찾는다. 이미 등록했거나 지워졌으면 null이다.
export async function findCheckDir(checkId: string) {
  if (!CHECK_ID_PATTERN.test(checkId)) return null;
  const { filesDir } = getPaths(checkId);
  const isFound = await stat(/* turbopackIgnore: true */ filesDir).catch(
    () => null,
  );
  return isFound ? filesDir : null;
}

// 파일을 고치기 전에 이전 통과 결과를 지워, 고친 뒤 검사하지 않은 파일이 등록되지 않게 한다.
export async function clearCheckResult(checkId: string) {
  const { zipPath, detailsPath } = getPaths(checkId);
  await rm(detailsPath, { force: true });
  await rm(zipPath, { force: true });
}

export async function saveCheckedTemplate(
  checkId: string,
  { details, zip }: { details: TemplateDetails; zip: Uint8Array },
) {
  const { zipPath, detailsPath } = getPaths(checkId);
  await writeFile(zipPath, zip);
  // 이 파일이 있으면 검사를 통과한 것이므로 마지막에 쓴다.
  await writeFile(detailsPath, JSON.stringify(details));
}

// 검사를 통과한 템플릿을 찾는다. 이미 등록했거나 임시 폴더가 지워졌으면 null이다.
export async function findCheckedTemplate(checkId: string) {
  if (!CHECK_ID_PATTERN.test(checkId)) return null;
  const { filesDir, zipPath, detailsPath } = getPaths(checkId);

  // 실행할 때 정해지는 임시 폴더라 빌드할 때 포함할 파일을 찾지 않게 한다.
  const json = await readFile(
    /* turbopackIgnore: true */ detailsPath,
    "utf8",
  ).catch(() => null);
  if (json === null) return null;
  return { filesDir, zipPath, details: JSON.parse(json) as TemplateDetails };
}

export async function removeCheckedTemplate(checkId: string) {
  await rm(getPaths(checkId).dir, { recursive: true, force: true });
}
