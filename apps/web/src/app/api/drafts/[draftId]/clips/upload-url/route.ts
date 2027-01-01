import { NextResponse } from "next/server";

import { z } from "zod";

import { createClipUploadUrl } from "@/features/draft/service/save-draft-clip";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

const BODY_SCHEMA = z.object({
  name: z.string().min(1),
  contentType: z.string(),
  size: z.number().int().positive(),
});

export async function POST(request: Request, { params }: Params) {
  const { draftId } = await params;
  try {
    const { name, contentType, size } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "업로드할 파일 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await createClipUploadUrl(
      draftId,
      name,
      { contentType, size },
      data.user?.id ?? null,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
