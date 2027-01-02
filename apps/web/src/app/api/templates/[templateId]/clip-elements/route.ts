import { NextResponse } from "next/server";

import { getTemplateClipElements } from "@/features/template/service/get-template-clip-elements";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ templateId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { templateId } = await params;

  try {
    const clipElements = await getTemplateClipElements(templateId);

    return NextResponse.json(clipElements);
  } catch (error) {
    return toErrorResponse(error);
  }
}
