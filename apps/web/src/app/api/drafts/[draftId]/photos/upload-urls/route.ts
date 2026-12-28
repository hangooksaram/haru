import { NextResponse } from "next/server";

import { createDraftPhotoUploadUrls } from "@/features/draft/service/add-draft-photos";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string }>;
};

type FileMetaInput = {
  contentType: string;
  size: number;
};

export async function POST(request: Request, { params }: Params) {
  const { draftId } = await params;
  const body = (await request.json()) as {
    label?: string;
    files?: FileMetaInput[];
  };

  if (!body.files || body.files.length === 0) {
    return NextResponse.json(
      { error: "업로드할 파일이 없습니다." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await createDraftPhotoUploadUrls(
      supabase,
      draftId,
      body.files,
      data.user?.id ?? null,
      typeof body.label === "string" ? body.label : undefined,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
