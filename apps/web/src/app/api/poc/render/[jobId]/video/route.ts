import { NextResponse } from "next/server";

import { getRenderJob } from "@/features/poc/service/render-jobs";

type Params = { params: Promise<{ jobId: string }> };

/** 완성된 MP4를 내려준다. PoC용이라 개발 환경에서만 동작한다. */
export async function GET(_request: Request, { params }: Params) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  const job = getRenderJob((await params).jobId);
  if (!job?.video) {
    return NextResponse.json(
      { error: "완성된 영상을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  return new Response(new Uint8Array(job.video), {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="haru-${job.templateId}.mp4"`,
    },
  });
}
