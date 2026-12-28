import { NextResponse } from "next/server";

import { signIn } from "@/features/auth/service/sign-in";
import { toErrorResponse } from "@/lib/toErrorResponse";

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
    return toErrorResponse(error);
  }
}
