import "server-only";

import {
  editTemplate,
  inspectTemplate,
  unzipTemplate,
} from "@haru/video-engine/server";

import {
  clearCheckResult,
  createCheckDir,
  findCheckDir,
  removeCheckedTemplate,
  saveCheckedTemplate,
} from "@/features/template/service/checked-template";
import type { CheckResult } from "@/features/template/types";
import type { TemplateEdits } from "@haru/video-engine/types";

async function inspectCheckDir(
  checkId: string,
  filesDir: string,
): Promise<CheckResult> {
  const { checks, passed, editable } = await inspectTemplate(filesDir);
  if (passed) await saveCheckedTemplate(checkId, passed);
  return {
    success: true,
    checkId,
    isPassed: passed !== null,
    checks,
    editable,
  };
}

// 템플릿 zip을 임시 폴더에 풀어 검사한다.
export async function checkTemplate(zip: Uint8Array): Promise<CheckResult> {
  const { checkId, filesDir } = await createCheckDir();

  try {
    await unzipTemplate(zip, filesDir);
  } catch (error) {
    console.error("[템플릿 검사] zip 풀기 실패", error);
    await removeCheckedTemplate(checkId);
    return { success: false, message: "zip 파일을 열지 못했습니다." };
  }

  try {
    return await inspectCheckDir(checkId, filesDir);
  } catch (error) {
    console.error("[템플릿 검사] 검사 실패", error);
    await removeCheckedTemplate(checkId);
    return { success: false, message: "검사 중 오류가 발생했습니다." };
  }
}

// 임시 폴더의 파일에서 선언에 적힌 값을 고치고 다시 검사한다.
export async function editCheckedTemplate(
  checkId: string,
  edits: TemplateEdits,
): Promise<CheckResult> {
  const filesDir = await findCheckDir(checkId);
  if (!filesDir) {
    return {
      success: false,
      message: "검사한 파일을 찾을 수 없습니다. zip을 다시 골라 주세요.",
    };
  }

  try {
    await clearCheckResult(checkId);
    await editTemplate(filesDir, edits);
    return await inspectCheckDir(checkId, filesDir);
  } catch (error) {
    console.error("[템플릿 검사] 수정 실패", error);
    return { success: false, message: "수정한 값을 저장하지 못했습니다." };
  }
}
