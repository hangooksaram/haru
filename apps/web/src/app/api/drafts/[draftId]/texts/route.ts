import { NextResponse } from "next/server";

import { z } from "zod";

import { isDraftStep } from "@/features/draft/lib/isDraftStep";
import { updateDraftTexts } from "@/features/draft/service/update-draft-texts";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { DraftStep } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string }>;
};

const BODY_SCHEMA = z.object({
  // text에는 줄바꿈을 넣을 수 없다.
  texts: z.array(
    z.object({
      type: z.string(),
      name: z.string(),
      text: z.string().regex(/^[^\r\n]*$/),
    }),
  ),
  lastStep: z.custom<DraftStep>(isDraftStep).optional(),
});

export async function PUT(request: Request, { params }: Params) {
  const { draftId } = await params;
  try {
    const { texts, lastStep } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "texts 또는 lastStep이 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    await updateDraftTexts(draftId, texts, data.user?.id ?? null, lastStep);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
