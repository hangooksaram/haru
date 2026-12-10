import { buildCroppedPhotoUrl } from "@/features/draft/service/cropped-photo-url";
import { getDraftPhotoSignedUrl } from "@/features/draft/service/draft-photo-storage";

import type { PhotoCrop } from "@/features/draft/types";
import type { Prisma } from "@haru/db";
import type { SupabaseClient } from "@supabase/supabase-js";

type TextItem = { name: string; text: string };
type PhotoItem = { name: string; storagePath: string; crop: Prisma.JsonValue };

export type VideoModificationsSource = {
  texts: TextItem[];
  photos: PhotoItem[];
};

// 시안·주문의 텍스트와 사진을 Creatomate modifications(요소 이름 → 값)로 바꾼다.
// 주문 사진도 시안 사진과 같은 버킷에 있어 같은 서명 URL 발급 함수를 쓴다.
export async function buildVideoModifications(
  supabase: SupabaseClient,
  source: VideoModificationsSource,
): Promise<Record<string, string>> {
  const modifications: Record<string, string> = {};

  for (const { name, text } of source.texts) {
    modifications[name] = text;
  }

  // 정책: 영상에는 크롭한 사진을 넣는다. Creatomate에 크롭 속성이 없어 서버가 잘라 주는 주소를 넘긴다.
  for (const photo of source.photos) {
    const sourceUrl = await getDraftPhotoSignedUrl(supabase, photo.storagePath);
    modifications[photo.name] = buildCroppedPhotoUrl(
      sourceUrl,
      photo.crop as PhotoCrop,
    );
  }

  return modifications;
}
