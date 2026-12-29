import { NextResponse } from "next/server";

import { z } from "zod";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { confirmDraftPhotos } from "@/features/draft/service/add-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { PhotoCrop } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string }>;
};

const BODY_SCHEMA = z.object({
  items: z
    .array(
      z.object({
        path: z.string().min(1),
        label: z.string().min(1),
        crop: z.custom<PhotoCrop>(isValidPhotoCrop),
      }),
    )
    .min(1),
});

export async function POST(request: Request, { params }: Params) {
  const { draftId } = await params;
  try {
    const { items } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "확정할 사진 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await confirmDraftPhotos(
      supabase,
      draftId,
      items,
      data.user?.id ?? null,
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
