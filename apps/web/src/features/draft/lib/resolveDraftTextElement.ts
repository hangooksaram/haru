import { elementKey } from "@/features/draft/lib/elementKey";

import type {
  TemplateTextElement,
  TemplateTextElementType,
} from "@/features/template/types";

type ResolvedDraftTextElement = {
  name: string;
  type: TemplateTextElementType;
  maxLength?: number;
};

function normalizeType(type: string): TemplateTextElementType | null {
  const normalized = type.normalize("NFC").replace(/\s+/g, "");

  if (normalized === "기본정보") return "기본정보";
  if (normalized === "자막") return "자막";

  return null;
}

export function resolveDraftTextElement(
  type: string,
  name: string,
  templateTextElements: TemplateTextElement[],
): ResolvedDraftTextElement | null {
  const normalizedType = normalizeType(type);
  if (!normalizedType) return null;

  const matched = templateTextElements.find(
    (element) => element.type === normalizedType && element.name === name,
  );
  if (!matched) return null;

  return {
    name: elementKey({ type: normalizedType, name }),
    type: normalizedType,
    maxLength: matched.maxLength,
  };
}
