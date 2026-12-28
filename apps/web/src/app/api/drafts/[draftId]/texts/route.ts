import { NextResponse } from "next/server";

import { isDraftStep } from "@/features/draft/lib/isDraftStep";
import { updateDraftTexts } from "@/features/draft/service/update-draft-texts";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { DraftTextInput } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string }>;
};

function isValidTextsPayload(texts: unknown): texts is DraftTextInput[] {
  if (!Array.isArray(texts)) return false;

  return texts.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as { type?: unknown }).type === "string" &&
      typeof (item as { name?: unknown }).name === "string" &&
      typeof (item as { text?: unknown }).text === "string",
  );
}

export async function PUT(request: Request, { params }: Params) {
  const { draftId } = await params;
  const body = await request.json();
  const texts = body?.texts;
  const lastStep = body?.lastStep;

  if (!isValidTextsPayload(texts)) {
    return NextResponse.json(
      { error: "texts가 올바르지 않습니다." },
      { status: 400 },
    );
  }

  if (lastStep !== undefined && !isDraftStep(lastStep)) {
    return NextResponse.json(
      { error: "lastStep이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  if (texts.some((item) => /[\r\n]/.test(item.text))) {
    return NextResponse.json(
      { error: "text에 줄바꿈을 포함할 수 없습니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    await updateDraftTexts(draftId, texts, data.user?.id ?? null, lastStep);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
