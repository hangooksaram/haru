import { NextResponse } from "next/server";

import {
  VerificationCodeExpiredError,
  VerificationCodeMismatchError,
} from "@/features/auth/errors";
import { verifyEmail } from "@/features/auth/service/verify-email";

export async function POST(request: Request) {
  const body = await request.json();
  const email = body?.email;
  const token = body?.token;

  if (typeof email !== "string" || typeof token !== "string") {
    return NextResponse.json(
      { error: "email, token이 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const { hasDraftConflict } = await verifyEmail(email, token);

    return NextResponse.json({ draftConflict: hasDraftConflict });
  } catch (error) {
    if (error instanceof VerificationCodeExpiredError) {
      return NextResponse.json(
        {
          error: "인증 코드가 만료됐어요. 새 코드를 받아 주세요.",
          code: "code_expired",
        },
        { status: 400 },
      );
    }

    if (error instanceof VerificationCodeMismatchError) {
      return NextResponse.json(
        {
          error: "코드가 일치하지 않아요. 메일의 코드를 다시 확인해 주세요.",
          code: "code_mismatch",
        },
        { status: 400 },
      );
    }

    throw error;
  }
}
