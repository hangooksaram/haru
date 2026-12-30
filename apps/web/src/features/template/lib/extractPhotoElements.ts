import { isInputField } from "@/features/template/lib/isInputField";

import type { TemplatePhotoElement } from "@/features/template/types";

// 템플릿 elements에서 사진 항목을 템플릿 순서대로 추출한다.
export function extractPhotoElements(
  elements: unknown,
): TemplatePhotoElement[] {
  if (!Array.isArray(elements)) return [];

  return elements
    .filter(isInputField)
    .filter((field) => field.kind === "photo");
}
