import { NextResponse } from "next/server";

import { findCurrentDraft } from "@/features/draft/service/find-current-draft";
import { createServerClient } from "@/lib/supabase/server";

// 요청자의 이 템플릿 현재 시안을 돌려준다. 없으면 null.
// 요청자는 클라이언트가 보낸 값이 아니라 세션에서 확인한 유저(익명 유저 포함)로 한다.
export async function GET(request: Request) {
  const templateId = new URL(request.url).searchParams.get("templateId");

  if (!templateId) {
    return NextResponse.json(
      { error: "templateId가 필요합니다." },
      { status: 400 },
    );
  }

  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json(null);

  return NextResponse.json(await findCurrentDraft(data.user.id, templateId));
}
