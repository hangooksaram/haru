import { NextResponse } from "next/server";

import { restoreDraft } from "@/features/draft/service/restore-draft";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function POST(_request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json(
      { error: "시안을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  try {
    return NextResponse.json(await restoreDraft(draftId, data.user.id));
  } catch (error) {
    return toErrorResponse(error);
  }
}
