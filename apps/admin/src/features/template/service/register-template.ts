import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@haru/db";

import {
  findCheckedTemplate,
  removeCheckedTemplate,
} from "@/features/template/service/checked-template";
import { uploadTemplateFiles } from "@/features/template/service/template-storage";
import type { RegisterResult } from "@/features/template/types";

type Params =
  // 등록할 때는 이름을 입력하고, 업데이트할 때는 기존 이름을 유지한다.
  { checkId: string; name: string } | { checkId: string; templateId: string };

// 검사를 통과한 템플릿을 R2에 올린 뒤 DB에 저장한다.
// DB는 업로드가 모두 끝난 다음에 바꾸므로, 중간에 실패하면 기존 템플릿이 그대로 남는다.
export async function registerTemplate(
  params: Params,
): Promise<RegisterResult> {
  const { checkId } = params;
  const checked = await findCheckedTemplate(checkId);
  if (!checked) {
    return {
      success: false,
      step: "validate",
      message: "검사 결과를 찾을 수 없습니다. 다시 검사해 주세요.",
    };
  }

  const isUpdate = "templateId" in params;
  if (isUpdate) {
    const existing = await prisma.template.findUnique({
      where: { id: params.templateId },
      select: { id: true },
    });
    if (!existing) {
      return {
        success: false,
        step: "validate",
        message: "템플릿을 찾을 수 없습니다.",
      };
    }
  }

  const id = isUpdate ? params.templateId : randomUUID();
  let storagePath: string;
  try {
    storagePath = await uploadTemplateFiles(id, checked);
  } catch (error) {
    console.error("[템플릿 등록] R2 업로드 실패", error);
    return {
      success: false,
      step: "upload",
      message: "템플릿 파일을 저장소에 올리지 못했습니다.",
    };
  }

  const { inputFields, duration, snapshotTime, aspectRatio } = checked.details;
  const now = new Date();
  const data = {
    elements: inputFields,
    duration,
    snapshotTime,
    aspectRatio,
    storagePath,
    updatedAt: now,
  };

  try {
    if (isUpdate) {
      await prisma.template.update({
        where: { id },
        // 바뀐 템플릿은 다시 시험 제작해야 하므로 비공개로 돌린다.
        data: { ...data, isActive: false, renderVerifiedAt: null },
      });
    } else {
      await prisma.template.create({
        data: { ...data, id, name: params.name, tags: [], createdAt: now },
      });
    }
  } catch (error) {
    console.error("[템플릿 등록] DB 저장 실패", error);
    return {
      success: false,
      step: "save",
      message: "DB 저장 중 오류가 발생했습니다.",
    };
  }

  // 이미 저장했으므로 임시 파일을 지우지 못해도 등록은 성공이다.
  await removeCheckedTemplate(checkId).catch((error: unknown) =>
    console.error("[템플릿 등록] 임시 파일 삭제 실패", error),
  );
  return { success: true, id, result: isUpdate ? "updated" : "registered" };
}
