import { NextResponse } from "next/server";

import { resolveTemplateLang } from "@/features/template/lib/resolveTemplateLang";
import { getPublicTemplate } from "@/features/template/service/get-public-template";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ templateId: string }>;
};

export async function GET(request: Request, { params }: Params) {
  const { templateId } = await params;
  const lang = resolveTemplateLang(
    new URL(request.url).searchParams.get("lang"),
  );

  try {
    const template = await getPublicTemplate(templateId, lang);

    return NextResponse.json(template);
  } catch (error) {
    return toErrorResponse(error);
  }
}
