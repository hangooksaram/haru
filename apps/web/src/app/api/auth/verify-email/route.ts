import { NextResponse } from "next/server";

import { verifyEmail } from "@/features/auth/service/verify-email";
import { toErrorResponse } from "@/lib/toErrorResponse";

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
    return toErrorResponse(error);
  }
}
