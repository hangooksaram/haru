import { join } from "node:path";

import { NextResponse } from "next/server";

import { renderLocally } from "@haru/video-engine/server";

import { isPocTemplateId } from "@/features/poc/lib/pocTemplates";

import type { TemplateValues } from "@/features/poc/types";

const TEMPLATES_DIR = join(process.cwd(), "public/templates");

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

/** 폼 값과 사진으로 템플릿을 렌더해 MP4로 돌려준다. PoC용이라 개발 환경에서만 동작한다. */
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

  try {
    const video = await renderLocally(
      {
        templateDir: join(TEMPLATES_DIR, templateId),
        texts: values,
        photoUrls,
      },
      request.signal,
    );

    return new Response(new Uint8Array(video), {
      headers: { "Content-Type": "video/mp4" },
    });
  } catch (error) {
    console.error("PoC 렌더 실패", error);
    return NextResponse.json(
      { error: "영상을 만들지 못했습니다." },
      { status: 500 },
    );
  }
}
