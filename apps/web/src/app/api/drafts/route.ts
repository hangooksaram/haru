import { NextResponse } from "next/server";

import { createDraft } from "@/features/draft/service/create-draft";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

export async function POST(request: Request) {
  const body = await request.json();
  const templateId = body?.templateId;

  if (typeof templateId !== "string" || templateId.length === 0) {
    return NextResponse.json(
      { error: "templateId가 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();
    const { id, created } = await createDraft(
      templateId,
      data.user?.id ?? null,
    );

    // 새로 만들면 201, 그 템플릿의 기존 시안을 돌려주면 200
    return NextResponse.json({ id }, { status: created ? 201 : 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
