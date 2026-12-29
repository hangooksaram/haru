import { NextResponse } from "next/server";

import { z } from "zod";

import { createDraftPhotoUploadUrls } from "@/features/draft/service/add-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

const BODY_SCHEMA = z.object({
  label: z.string().optional(),
  files: z
    .array(z.object({ contentType: z.string(), size: z.number() }))
    .min(1),
});

export async function POST(request: Request, { params }: Params) {
  const { draftId } = await params;
  try {
    const { label, files } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "업로드할 파일 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await createDraftPhotoUploadUrls(
      supabase,
      draftId,
      files,
      data.user?.id ?? null,
      label,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
