import { NextResponse } from "next/server";

import { EmailSendRateLimitError } from "@/features/auth/errors";
import { resendVerificationCode } from "@/features/auth/service/resend-verification-code";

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
    if (error instanceof EmailSendRateLimitError) {
      return NextResponse.json(
        {
          error:
            "요청이 많아 잠시 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.",
        },
        { status: 429 },
      );
    }

    throw error;
  }
}
