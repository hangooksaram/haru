import { removeHyphens } from "@/features/draft/lib/removeHyphens";

import type { PhotoLabelGroup } from "@/features/draft/lib/groupPhotoLabels";

// 슬롯 아래 캡션과 같은 규칙으로 "라벨 · 번호"를 만든다. 슬롯이 1개인 라벨은 라벨 이름만 쓴다.
export function getPhotoSlotCaption(
  group: PhotoLabelGroup,
  slotName: string,
): string {
  const label = removeHyphens(group.label);
  if (group.slotNames.length === 1) return label;

  return `${label} · ${removeHyphens(slotName.slice(group.label.length + 1))}`;
}
