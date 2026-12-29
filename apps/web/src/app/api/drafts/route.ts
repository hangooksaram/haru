import { NextResponse } from "next/server";

import { z } from "zod";

import { createDraft } from "@/features/draft/service/create-draft";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({ templateId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const { templateId } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "templateId가 필요합니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    // 익명 유저는 세션이 있으므로 통과한다. 세션이 아예 없으면 소유자 없는 시안이 생기므로 거부한다.
    if (!data.user) {
      return NextResponse.json(
        { error: "인증 정보가 없습니다." },
        { status: 401 },
      );
    }

    const { id, created } = await createDraft(templateId, data.user.id);

    // 새로 만들면 201, 그 템플릿의 기존 시안을 돌려주면 200
    return NextResponse.json({ id }, { status: created ? 201 : 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
