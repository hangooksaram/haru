import { NextResponse } from "next/server";

import { isPocTemplateId } from "@/features/poc/lib/pocTemplates";
import { startRenderJob } from "@/features/poc/service/render-jobs";

import type { TemplateValues } from "@/features/poc/types";

function isTemplateValues(value: unknown): value is TemplateValues {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((item) => typeof item === "string")
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function toDataUrl(file: File) {
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  return `data:${file.type};base64,${base64}`;
}

/** 폼 값과 사진으로 템플릿 렌더를 시작하고 작업 번호를 바로 돌려준다. PoC용이라 개발 환경에서만 동작한다. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  const formData = await request.formData();
  const templateId = formData.get("templateId");
  if (!isPocTemplateId(templateId)) {
    return NextResponse.json(
      { error: "templateId가 올바르지 않습니다." },
      { status: 400 },
    );
  }

  const valuesField = formData.get("values");
  const values =
    typeof valuesField === "string" ? parseJson(valuesField) : null;

  if (!isTemplateValues(values)) {
    return NextResponse.json(
      { error: "values가 필요합니다." },
      { status: 400 },
    );
  }

  const photoUrls: Record<string, string> = {};
  for (const [variableId, field] of formData) {
    if (field instanceof File) photoUrls[variableId] = await toDataUrl(field);
  }

  const jobId = startRenderJob(templateId, values, photoUrls);
  return NextResponse.json({ jobId }, { status: 202 });
}
