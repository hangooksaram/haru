import { NextResponse } from "next/server";

import { getRenderJob } from "@/features/poc/service/render-jobs";

type Params = { params: Promise<{ jobId: string }> };

/** 렌더 작업의 상태를 돌려준다. PoC용이라 개발 환경에서만 동작한다. */
export async function GET(_request: Request, { params }: Params) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  const job = getRenderJob((await params).jobId);
  if (!job) {
    return NextResponse.json(
      { error: "렌더 작업을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  return NextResponse.json({ status: job.status });
}
