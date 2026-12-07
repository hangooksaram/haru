import type { TemplatePhotoElement } from "@/features/template/types";

export type PhotoLabelGroup = {
  label: string;
  slots: TemplatePhotoElement[];
};

// 어드민이 같은 group끼리 붙여 정렬해 두었으므로, group이 바뀔 때마다 새 라벨로 나눈다.
export function groupPhotoLabels(
  elements: TemplatePhotoElement[],
): PhotoLabelGroup[] {
  const groups: PhotoLabelGroup[] = [];

  for (const element of elements) {
    const last = groups.at(-1);
    if (last && last.label === element.group) {
      last.slots.push(element);
    } else {
      groups.push({ label: element.group, slots: [element] });
    }
  }

  return groups;
}
