import { NextResponse } from "next/server";

import { getTemplatePhotoElements } from "@/features/template/service/get-template-photo-elements";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ templateId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { templateId } = await params;

  try {
    const photoElements = await getTemplatePhotoElements(templateId);

    return NextResponse.json(photoElements);
  } catch (error) {
    return toErrorResponse(error);
  }
}
