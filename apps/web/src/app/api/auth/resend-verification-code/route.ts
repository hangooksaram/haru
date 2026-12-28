import { NextResponse } from "next/server";

import { resendVerificationCode } from "@/features/auth/service/resend-verification-code";
import { toErrorResponse } from "@/lib/toErrorResponse";

export async function POST(request: Request) {
  const body = await request.json();
  const email = body?.email;

  if (typeof email !== "string") {
    return NextResponse.json({ error: "email이 필요합니다." }, { status: 400 });
  }

  try {
    await resendVerificationCode(email);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
