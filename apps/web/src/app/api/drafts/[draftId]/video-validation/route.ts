import { NextResponse } from "next/server";

import { validateDraftVideo } from "@/features/video/service/validate-draft-video";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { draftId } = await params;

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await validateDraftVideo(
      supabase,
      draftId,
      data.user?.id ?? null,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
