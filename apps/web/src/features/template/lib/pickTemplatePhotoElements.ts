import type { TemplatePhotoElement } from "@/features/template/types";

function isTemplatePhotoElement(
  element: unknown,
): element is TemplatePhotoElement {
  if (typeof element !== "object" || element === null) return false;

  return (element as { type?: unknown }).type === "image";
}

// 템플릿 elements에서 사진 요소만 고른다. 묶기·정렬·그룹 이름은 어드민이 가져올 때 끝내 두었다.
export function pickTemplatePhotoElements(
  elements: unknown,
): TemplatePhotoElement[] {
  if (!Array.isArray(elements)) return [];

  return elements.filter(isTemplatePhotoElement);
}
