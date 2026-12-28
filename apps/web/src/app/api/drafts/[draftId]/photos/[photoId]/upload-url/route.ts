import { NextResponse } from "next/server";

import { createReplaceDraftPhotoUploadUrl } from "@/features/draft/service/replace-draft-photo";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ draftId: string; photoId: string }>;
};

type FileMetaInput = {
  contentType: string;
  size: number;
};

export async function POST(request: Request, { params }: Params) {
  const { photoId } = await params;
  const body = (await request.json()) as FileMetaInput;

  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();

    const result = await createReplaceDraftPhotoUploadUrl(
      supabase,
      photoId,
      body,
      data.user?.id ?? null,
    );

    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
