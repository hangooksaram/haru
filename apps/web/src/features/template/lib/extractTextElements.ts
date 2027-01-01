import { isInputField } from "@/features/template/lib/isInputField";

import type { TemplateTextElement } from "@/features/template/types";

// 자막 id는 "caption_번호" 형식이다.
function captionNumber(id: string): number {
  return Number(id.split("_")[1]);
}

// 템플릿 elements에서 글자 항목을 추출한다.
// 기본정보(info·date)는 템플릿 순서를 유지하고, 자막은 그 뒤에 번호 순으로 둔다.
export function extractTextElements(elements: unknown): TemplateTextElement[] {
  if (!Array.isArray(elements)) return [];

  const textElements = elements
    .filter(isInputField)
    .filter((field) => field.kind !== "photo" && field.kind !== "clip");

  return [
    ...textElements.filter((field) => field.kind !== "caption"),
    ...textElements
      .filter((field) => field.kind === "caption")
      .sort((a, b) => captionNumber(a.id) - captionNumber(b.id)),
  ];
}
