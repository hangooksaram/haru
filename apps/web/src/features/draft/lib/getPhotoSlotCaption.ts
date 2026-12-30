import { getPhotoNumber } from "@/features/draft/lib/getPhotoNumber";

import type { PhotoLabelGroup } from "@/features/draft/lib/groupPhotoLabels";

// "라벨 · 번호"를 만든다. 사진이 1장인 라벨은 라벨 이름만 쓴다.
export function getPhotoSlotCaption(
  group: PhotoLabelGroup,
  slotName: string,
): string {
  if (group.slotNames.length === 1) return group.label;

  return `${group.label} · ${getPhotoNumber(slotName)}`;
}
