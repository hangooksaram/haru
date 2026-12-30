import { buildCroppedPhotoPath } from "./cropped-photo-url";
import { getDraftPhotoSignedUrl } from "./draft-photo-storage";

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { Prisma } from "@haru/db";
import type { SupabaseClient } from "@supabase/supabase-js";

type DraftPhotoRow = {
  id: string;
  name: string;
  position: number;
  storagePath: string;
  crop: Prisma.JsonValue;
};

// draft_photos 행을 화면에 내려줄 사진으로 바꾼다. 원본 서명 URL과 잘린 사진 주소를 함께 만든다.
export async function toDraftPhoto(
  supabase: SupabaseClient,
  row: DraftPhotoRow,
): Promise<DraftPhoto> {
  const url = await getDraftPhotoSignedUrl(supabase, row.storagePath);
  // crop은 저장할 때 isValidPhotoCrop으로 검증해 { x, y, width, height }만 들어간다.
  const crop = row.crop as PhotoCrop;

  return {
    id: row.id,
    name: row.name,
    position: row.position,
    url,
    crop,
    croppedUrl: buildCroppedPhotoPath(url, crop),
  };
}
