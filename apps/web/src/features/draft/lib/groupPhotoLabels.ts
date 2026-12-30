import { getPhotoNumber } from "@/features/draft/lib/getPhotoNumber";

import type { TemplatePhotoElement } from "@/features/template/types";

export type PhotoLabelGroup = {
  // 사진의 종류. 라벨은 겹칠 수 있어 이 값으로 구분한다.
  id: string;
  label: string;
  // 사진 항목 id. 번호 순이다.
  slotNames: string[];
};

// 정책: 종류가 같은 사진은 한 라벨의 서로 다른 입력으로 묶는다. 라벨 순서는 템플릿 순서를 따른다.
export function groupPhotoLabels(
  photoElements: TemplatePhotoElement[],
): PhotoLabelGroup[] {
  const groups = new Map<string, PhotoLabelGroup>();

  for (const { id, group, label } of photoElements) {
    const existing = groups.get(group);
    if (existing) existing.slotNames.push(id);
    else groups.set(group, { id: group, label, slotNames: [id] });
  }

  return [...groups.values()].map((group) => ({
    ...group,
    slotNames: group.slotNames.sort(
      (a, b) => getPhotoNumber(a) - getPhotoNumber(b),
    ),
  }));
}
