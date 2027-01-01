import { isInputField } from "@/features/template/lib/isInputField";

import type { TemplateClipElement } from "@/features/template/types";

// 템플릿 elements에서 클립 항목을 템플릿 순서대로 추출한다.
export function extractClipElements(elements: unknown): TemplateClipElement[] {
  if (!Array.isArray(elements)) return [];

  return elements.filter(isInputField).filter((field) => field.kind === "clip");
}
