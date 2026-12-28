import { NextResponse } from "next/server";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { confirmReplaceDraftPhoto } from "@/features/draft/service/replace-draft-photo";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  const { photoId } = await params;
  const body = (await request.json()) as { path?: string; crop?: unknown };
  const { path, crop } = body;

  if (!path) {
    return NextResponse.json(
      { error: "확정할 사진이 없습니다." },
      { status: 400 },
    );
  }
  if (!isValidPhotoCrop(crop)) {
    return NextResponse.json(
      { error: "크롭 영역이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const photo = await confirmReplaceDraftPhoto(
      supabase,
      photoId,
      path,
      crop,
      data.user?.id ?? null,
    );

    return NextResponse.json(photo);
  } catch (error) {
    return toErrorResponse(error);
  }
}
