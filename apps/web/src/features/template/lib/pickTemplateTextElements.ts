import type { TemplateTextElement } from "@/features/template/types";

function isTemplateTextElement(
  element: unknown,
): element is TemplateTextElement {
  if (typeof element !== "object" || element === null) return false;

  const { type } = element as { type?: unknown };
  return type === "기본정보" || type === "자막";
}

// 템플릿 elements에서 텍스트 요소만 고른다. 분류·정렬은 어드민이 가져올 때 끝내 두었다.
export function pickTemplateTextElements(
  elements: unknown,
): TemplateTextElement[] {
  if (!Array.isArray(elements)) return [];

  return elements.filter(isTemplateTextElement);
}
