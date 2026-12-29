import { NextResponse } from "next/server";

import { z } from "zod";

import { resendVerificationCode } from "@/features/auth/service/resend-verification-code";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({ email: z.string() });

export async function POST(request: Request) {
  try {
    const { email } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "email이 필요합니다.",
    );
    await resendVerificationCode(email);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
