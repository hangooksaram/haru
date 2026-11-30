import { NextResponse } from "next/server";

import { getDraftConflict } from "@/features/draft/service/get-draft-conflict";
import { createServerClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  const conflict = data.user
    ? await getDraftConflict(draftId, data.user.id)
    : null;

  if (!conflict) {
    return NextResponse.json(
      { error: "충돌한 시안을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  return NextResponse.json(conflict);
}
