import { NextResponse } from "next/server";

import { z } from "zod";

import { verifyEmail } from "@/features/auth/service/verify-email";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({ email: z.string(), token: z.string() });

export async function POST(request: Request) {
  try {
    const { email, token } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "email, token이 필요합니다.",
    );
    const { hasDraftConflict } = await verifyEmail(email, token);

    return NextResponse.json({ draftConflict: hasDraftConflict });
  } catch (error) {
    return toErrorResponse(error);
  }
}
