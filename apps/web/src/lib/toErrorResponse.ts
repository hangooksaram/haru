import { NextResponse } from "next/server";

import { AppError } from "@/lib/AppError";

// 라우트의 catch에서 쓴다. AppError가 아니면 내부 정보가 새지 않도록 다시 던져 500으로 처리한다.
export function toErrorResponse(error: unknown): NextResponse {
  if (!(error instanceof AppError)) throw error;

  return NextResponse.json(
    { error: error.publicMessage, code: error.code },
    { status: error.status },
  );
}
