import { NextResponse } from "next/server";

import { handleCreatomateWebhook } from "@/features/video/service/handle-creatomate-webhook";

import type { CreatomateRender } from "@/features/video/service/creatomate-render";

function isCreatomateRender(value: unknown): value is CreatomateRender {
  if (typeof value !== "object" || value === null) return false;
  const render = value as Record<string, unknown>;
  return typeof render.id === "string" && typeof render.status === "string";
}

// Creatomate가 렌더 완료·실패 시 render 객체를 POST한다.
// 웹훅 서명이 없어 렌더 요청 때 webhook_url에 붙인 비밀 토큰으로 발신자를 확인한다.
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token || token !== process.env.CREATOMATE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "인증에 실패했습니다." },
      { status: 401 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  if (!isCreatomateRender(body)) {
    return NextResponse.json(
      { error: "웹훅 본문이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  await handleCreatomateWebhook(body);

  return NextResponse.json({ ok: true });
}
