import { NextResponse } from "next/server";

import {
  DraftForbiddenError,
  DraftNotEditableError,
  DraftPhotoNotFoundError,
} from "@/features/draft/errors";
import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { updateDraftPhotoCrop } from "@/features/draft/service/update-draft-photo-crop";
import { createServerClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  const { photoId } = await params;
  const body = (await request.json()) as { crop?: unknown };
  const crop = body.crop;

  if (!isValidPhotoCrop(crop)) {
    return NextResponse.json(
      { error: "크롭 영역이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const photo = await updateDraftPhotoCrop(
      supabase,
      photoId,
      crop,
      data.user?.id ?? null,
    );

    return NextResponse.json(photo);
  } catch (error) {
    if (
      error instanceof DraftPhotoNotFoundError ||
      error instanceof DraftForbiddenError
    ) {
      return NextResponse.json(
        { error: "사진을 찾을 수 없습니다." },
        { status: 404 },
      );
    }
    if (error instanceof DraftNotEditableError) {
      return NextResponse.json(
        { error: "더 이상 수정할 수 없는 시안입니다." },
        { status: 409 },
      );
    }

    throw error;
  }
}
