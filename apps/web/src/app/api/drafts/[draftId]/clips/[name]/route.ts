import { after, NextResponse } from "next/server";

import { z } from "zod";

import {
  deleteDraftClip,
  saveDraftClip,
  updateDraftClipStartTime,
} from "@/features/draft/service/save-draft-clip";
import { trimDraftClip } from "@/features/draft/service/trim-draft-clip";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string; name: string }>;
};

// 응답을 보낸 뒤 클립을 자르는 시간까지 포함한다. 300초는 Vercel Hobby 플랜의 최대값이다.
export const maxDuration = 300;

const START_TIME_SCHEMA = z.number().nonnegative();

const PUT_BODY_SCHEMA = z.object({
  path: z.string().min(1),
  startTime: START_TIME_SCHEMA,
});

export async function PUT(request: Request, { params }: Params) {
  const { draftId, name } = await params;
  try {
    const body = await parseJsonBody(
      request,
      PUT_BODY_SCHEMA,
      "저장할 클립 정보가 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const { clip, trimJob } = await saveDraftClip(
      draftId,
      name,
      body,
      data.user?.id ?? null,
    );
    after(() => trimDraftClip(trimJob));

    return NextResponse.json(clip);
  } catch (error) {
    return toErrorResponse(error);
  }
}

const PATCH_BODY_SCHEMA = z.object({ startTime: START_TIME_SCHEMA });

export async function PATCH(request: Request, { params }: Params) {
  const { draftId, name } = await params;
  try {
    const { startTime } = await parseJsonBody(
      request,
      PATCH_BODY_SCHEMA,
      "구간 시작 시각이 올바르지 않습니다.",
    );
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const { clip, trimJob } = await updateDraftClipStartTime(
      draftId,
      name,
      startTime,
      data.user?.id ?? null,
    );
    after(() => trimDraftClip(trimJob));

    return NextResponse.json(clip);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const { draftId, name } = await params;
  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    await deleteDraftClip(draftId, name, data.user?.id ?? null);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
