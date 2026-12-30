import { groupPhotoLabels } from "@/features/draft/lib/groupPhotoLabels";

import type { TemplatePhotoElement } from "@/features/template/types";

// 정책: 화면에 보이는 순서(라벨이 처음 나오는 순서 → 라벨 안 번호 순)대로 빈 라벨을 계산한다 (업로드 순서대로 빈 라벨에 채우기 위함)
// targetLabel이 주어지면(특정 빈 슬롯에 업로드한 경우) 그 라벨을 1순위로, 같은 라벨의 나머지 빈 슬롯을 그다음으로 채운다.
export function resolveEmptyPhotoLabels(
  photoElements: TemplatePhotoElement[],
  filledLabels: string[],
  targetLabel?: string,
): string[] {
  const filled = new Set(filledLabels);
  const groups = groupPhotoLabels(photoElements).map((group) =>
    group.slotNames.filter((name) => !filled.has(name)),
  );
  const empty = groups.flat();

  if (!targetLabel || !empty.includes(targetLabel)) return empty;

  const targetGroup = groups.find((group) => group.includes(targetLabel))!;
  const prioritized = [
    targetLabel,
    ...targetGroup.filter((name) => name !== targetLabel),
  ];

  return [
    ...prioritized,
    ...empty.filter((name) => !prioritized.includes(name)),
  ];
}
