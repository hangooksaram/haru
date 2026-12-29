import { NextResponse } from "next/server";

import { z } from "zod";

import { swapDraftPhotos } from "@/features/draft/service/swap-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

const BODY_SCHEMA = z.object({ from: z.string(), to: z.string() });

export async function PATCH(request: Request, { params }: Params) {
  const { draftId } = await params;
  try {
    const { from, to } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "from, to가 필요합니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    await swapDraftPhotos(draftId, from, to, data.user?.id ?? null);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
