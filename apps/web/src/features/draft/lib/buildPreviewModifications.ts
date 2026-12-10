import type { DraftPhoto, DraftSavedText } from "@/features/draft/types";

// 미리보기에 넣을 Creatomate modifications(요소 이름 → 값).
// 정책: 미리보기에는 크롭한 사진을 노출한다.
export function buildPreviewModifications(
  photos: DraftPhoto[],
  texts: DraftSavedText[],
): Record<string, string> {
  const modifications: Record<string, string> = {};
  for (const text of texts) modifications[text.name] = text.text;
  for (const photo of photos) modifications[photo.name] = photo.croppedUrl;
  return modifications;
}
