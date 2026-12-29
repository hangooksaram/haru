import { NextResponse } from "next/server";

import { z } from "zod";

import { createOrderFromDraft } from "@/features/order/service/create-order-from-draft";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({ draftId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const { draftId } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "draftId가 필요합니다.",
    );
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
