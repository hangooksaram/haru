import { NextResponse } from "next/server";

import { z } from "zod";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { confirmReplaceDraftPhoto } from "@/features/draft/service/replace-draft-photo";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { PhotoCrop } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

const BODY_SCHEMA = z.object({
  path: z.string().min(1),
  crop: z.custom<PhotoCrop>(isValidPhotoCrop),
});

export async function PUT(request: Request, { params }: Params) {
  const { photoId } = await params;
  try {
    const { path, crop } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "확정할 사진 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const photo = await confirmReplaceDraftPhoto(
      supabase,
      photoId,
      path,
      crop,
      data.user?.id ?? null,
    );

    return NextResponse.json(photo);
  } catch (error) {
    return toErrorResponse(error);
  }
}
