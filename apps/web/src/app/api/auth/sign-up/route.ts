import { NextResponse } from "next/server";

import {
  EmailAlreadyRegisteredError,
  EmailSendRateLimitError,
  TermsNotAgreedError,
} from "@/features/auth/errors";
import { signUp } from "@/features/auth/service/sign-up";

export async function POST(request: Request) {
  const body = await request.json();
  const email = body?.email;
  const password = body?.password;
  const agreedToTerms = body?.agreedToTerms === true;

  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json(
      { error: "email, password가 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const result = await signUp(email, password, agreedToTerms);

    if (result.status === "signed_in") {
      return NextResponse.json(
        { status: result.status, draftConflict: result.hasDraftConflict },
        { status: 201 },
      );
    }

    return NextResponse.json(
      { status: result.status, pendingResignup: result.isPendingResignup },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof TermsNotAgreedError) {
      return NextResponse.json(
        { error: "이용약관에 동의해야 가입할 수 있습니다." },
        { status: 400 },
      );
    }

    if (error instanceof EmailAlreadyRegisteredError) {
      return NextResponse.json(
        { error: "이미 가입된 이메일입니다." },
        { status: 409 },
      );
    }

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
