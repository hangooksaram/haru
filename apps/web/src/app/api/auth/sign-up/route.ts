import { NextResponse } from "next/server";

import { signUp } from "@/features/auth/service/sign-up";
import { toErrorResponse } from "@/lib/toErrorResponse";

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
    return toErrorResponse(error);
  }
}
