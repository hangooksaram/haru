import { NextResponse } from "next/server";

import { z } from "zod";

import { DraftNotFoundError } from "@/features/draft/errors";
import { isDraftStep } from "@/features/draft/lib/isDraftStep";
import { deleteDraft } from "@/features/draft/service/delete-draft";
import { getDraft } from "@/features/draft/service/get-draft";
import { updateDraftLastStep } from "@/features/draft/service/update-draft-last-step";
import { createServerClient } from "@/lib/supabase/server";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { DraftStep } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  try {
    const draft = await getDraft(supabase, draftId, data.user?.id ?? null);

    if (!draft) throw new DraftNotFoundError(draftId);

    return NextResponse.json(draft);
  } catch (error) {
    return toErrorResponse(error);
  }
}

const PATCH_BODY_SCHEMA = z.object({
  lastStep: z.custom<DraftStep>(isDraftStep),
});

export async function PATCH(request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  try {
    const { lastStep } = await parseJsonBody(
      request,
      PATCH_BODY_SCHEMA,
      "lastStep이 올바르지 않습니다.",
    );
    const updated = await updateDraftLastStep(
      draftId,
      data.user?.id ?? null,
      lastStep,
    );

    if (!updated) throw new DraftNotFoundError(draftId);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  try {
    const deleted = await deleteDraft(supabase, draftId, data.user?.id ?? null);

    if (!deleted) throw new DraftNotFoundError(draftId);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
