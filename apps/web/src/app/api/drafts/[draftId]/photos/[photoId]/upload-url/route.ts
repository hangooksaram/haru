import { NextResponse } from "next/server";

import { z } from "zod";

import { createReplaceDraftPhotoUploadUrl } from "@/features/draft/service/replace-draft-photo";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

const BODY_SCHEMA = z.object({ contentType: z.string(), size: z.number() });

export async function POST(request: Request, { params }: Params) {
  const { photoId } = await params;
  try {
    const file = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "업로드할 파일 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await createReplaceDraftPhotoUploadUrl(
      supabase,
      photoId,
      file,
      data.user?.id ?? null,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
