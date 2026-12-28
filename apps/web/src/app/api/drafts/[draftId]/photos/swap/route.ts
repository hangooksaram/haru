import { NextResponse } from "next/server";

import { swapDraftPhotos } from "@/features/draft/service/swap-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  const { draftId } = await params;
  const body = await request.json();
  const { from, to } = body ?? {};

  if (typeof from !== "string" || typeof to !== "string") {
    return NextResponse.json(
      { error: "from, to가 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    await swapDraftPhotos(draftId, from, to, data.user?.id ?? null);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
