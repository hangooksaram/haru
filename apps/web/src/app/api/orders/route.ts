import { NextResponse } from "next/server";

import { createOrderFromDraft } from "@/features/order/service/create-order-from-draft";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

export async function POST(request: Request) {
  const body = await request.json();
  const draftId = body?.draftId;

  if (typeof draftId !== "string" || draftId.length === 0) {
    return NextResponse.json(
      { error: "draftId가 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    if (!data.user || data.user.is_anonymous) {
      return NextResponse.json(
        { error: "인증 정보가 없습니다." },
        { status: 401 },
      );
    }

    const order = await createOrderFromDraft(supabase, draftId, data.user.id);

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
