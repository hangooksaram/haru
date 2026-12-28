import { NextResponse } from "next/server";

import { getTemplateTextElements } from "@/features/template/service/get-template-text-elements";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ templateId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { templateId } = await params;

  try {
    const elements = await getTemplateTextElements(templateId);

    return NextResponse.json(elements);
  } catch (error) {
    return toErrorResponse(error);
  }
}
