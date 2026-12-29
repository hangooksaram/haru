import { NextResponse } from "next/server";

import { z } from "zod";

import { signUp } from "@/features/auth/service/sign-up";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

const BODY_SCHEMA = z.object({
  email: z.string(),
  password: z.string(),
  agreedToTerms: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const {
      email,
      password,
      agreedToTerms = false,
    } = await parseJsonBody(
      request,
      BODY_SCHEMA,
      "email, password가 필요합니다.",
    );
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
