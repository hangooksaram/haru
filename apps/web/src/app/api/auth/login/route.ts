import { NextResponse } from "next/server";

import { z } from "zod";

import { signIn } from "@/features/auth/service/sign-in";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({ email: z.string(), password: z.string() });

export async function POST(request: Request) {
  try {
    const { email, password } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "email, password가 필요합니다.",
    );
    const { hasDraftConflict } = await signIn(email, password);

    return NextResponse.json({ draftConflict: hasDraftConflict });
  } catch (error) {
    return toErrorResponse(error);
  }
}
