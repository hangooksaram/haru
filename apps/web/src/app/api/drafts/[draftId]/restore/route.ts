import { NextResponse } from "next/server";

import {
  DraftNotFoundError,
  DraftRestoreConflictError,
} from "@/features/draft/errors";
import { restoreDraft } from "@/features/draft/service/restore-draft";
import { createServerClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ draftId: string }>;
};

export async function POST(_request: Request, { params }: Params) {
  const { draftId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json(
      { error: "시안을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  try {
    return NextResponse.json(await restoreDraft(draftId, data.user.id));
  } catch (error) {
    if (error instanceof DraftNotFoundError) {
      return NextResponse.json(
        { error: "시안을 찾을 수 없습니다." },
        { status: 404 },
      );
    }
    if (error instanceof DraftRestoreConflictError) {
      return NextResponse.json(
        { error: "복구할 수 없는 시안입니다." },
        { status: 409 },
      );
    }

    throw error;
  }
}
