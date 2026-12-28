import { NextResponse } from "next/server";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";
import { confirmDraftPhotos } from "@/features/draft/service/add-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

import type { PhotoCrop } from "@/features/draft/types";

type Params = {
  params: Promise<{ draftId: string }>;
};

type ConfirmItemInput = {
  path: string;
  label: string;
  crop: unknown;
};

export async function POST(request: Request, { params }: Params) {
  const { draftId } = await params;
  const body = (await request.json()) as { items?: ConfirmItemInput[] };

  if (!body.items || body.items.length === 0) {
    return NextResponse.json(
      { error: "확정할 사진이 없습니다." },
      { status: 400 },
    );
  }

  const items = body.items;
  if (!items.every((item) => isValidPhotoCrop(item.crop))) {
    return NextResponse.json(
      { error: "크롭 영역이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await confirmDraftPhotos(
      supabase,
      draftId,
      items as (ConfirmItemInput & { crop: PhotoCrop })[],
      data.user?.id ?? null,
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
