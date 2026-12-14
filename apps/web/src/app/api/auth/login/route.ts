import { NextResponse } from "next/server";

import {
  EmailNotConfirmedError,
  InvalidCredentialsError,
} from "@/features/auth/errors";
import { signIn } from "@/features/auth/service/sign-in";

export async function POST(request: Request) {
  const body = await request.json();
  const email = body?.email;
  const password = body?.password;

  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json(
      { error: "email, password가 필요합니다." },
      { status: 400 },
    );
  }

  try {
    const { hasDraftConflict } = await signIn(email, password);

    return NextResponse.json({ draftConflict: hasDraftConflict });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return NextResponse.json(
        { error: "이메일 또는 비밀번호가 올바르지 않습니다." },
        { status: 401 },
      );
    }

    if (error instanceof EmailNotConfirmedError) {
      return NextResponse.json(
        {
          error: "이메일 인증이 아직 끝나지 않았어요.",
          code: "email_not_confirmed",
        },
        { status: 403 },
      );
    }

    throw error;
  }
}
