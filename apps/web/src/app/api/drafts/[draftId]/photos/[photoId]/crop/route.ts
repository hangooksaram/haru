import { NextResponse } from "next/server";

import { z } from "zod";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { updateDraftPhotoCrop } from "@/features/draft/service/update-draft-photo-crop";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { PhotoCrop } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

const BODY_SCHEMA = z.object({ crop: z.custom<PhotoCrop>(isValidPhotoCrop) });

export async function PATCH(request: Request, { params }: Params) {
  const { photoId } = await params;
  try {
    const { crop } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "크롭 영역이 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const photo = await updateDraftPhotoCrop(
      supabase,
      photoId,
      crop,
      data.user?.id ?? null,
    );

    return NextResponse.json(photo);
  } catch (error) {
    return toErrorResponse(error);
  }
}
