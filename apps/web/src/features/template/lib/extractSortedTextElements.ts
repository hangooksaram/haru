import type { TemplateTextElement } from "@/features/template/types";

const PLACEHOLDER_PATTERN = /\{\{\s*([^{}|]+?)\s*(?:\|[^{}]*)?\}\}/g;

function isSubtitlePrefix(prefix: string): boolean {
  return prefix.normalize("NFC").replace(/\s+/g, "") === "자막";
}

function toSubtitleElement(
  name: string,
  text: string,
  maxLength: unknown,
): TemplateTextElement | null {
  const separatorIndex = name.indexOf("_");
  if (separatorIndex === -1) return null;
  if (!isSubtitlePrefix(name.slice(0, separatorIndex))) return null;

  return {
    type: "자막",
    name: name.slice(separatorIndex + 1),
    text,
    ...(typeof maxLength === "number" ? { maxLength } : {}),
  };
}

// 자막 name은 "번호*최대 글자 수" 형식이므로 * 앞의 번호로 정렬한다.
function subtitleNumber(name: string): number {
  return Number(name.split("*")[0]);
}

function toBasicInfoElements(text: string): TemplateTextElement[] {
  return Array.from(text.matchAll(PLACEHOLDER_PATTERN), ([, name]) => ({
    type: "기본정보",
    name,
    text: "",
  }));
}

function toTextElements(element: unknown): TemplateTextElement[] {
  if (typeof element !== "object" || element === null) return [];

  const { type, name, text, maxLength } = element as {
    type?: unknown;
    name?: unknown;
    text?: unknown;
    maxLength?: unknown;
  };

  if (type !== "text" || typeof name !== "string" || typeof text !== "string") {
    return [];
  }

  // placeholder가 있으면 이름이 자막_이어도 기본정보로 본다.
  const basicInfo = toBasicInfoElements(text);
  if (basicInfo.length > 0) return basicInfo;

  const subtitle = toSubtitleElement(name, text, maxLength);
  return subtitle ? [subtitle] : [];
}

function removeDuplicateBasicInfo(
  elements: TemplateTextElement[],
): TemplateTextElement[] {
  const seen = new Set<string>();

  return elements.filter((element) => {
    if (element.type !== "기본정보") return true;
    if (seen.has(element.name)) return false;
    seen.add(element.name);
    return true;
  });
}

function sortSubtitles(elements: TemplateTextElement[]): TemplateTextElement[] {
  const result = [...elements];
  const subtitleIndexes = result
    .map((_, index) => index)
    .filter((index) => result[index].type === "자막");
  const sortedSubtitles = subtitleIndexes
    .map((index) => result[index])
    .sort((a, b) => subtitleNumber(a.name) - subtitleNumber(b.name));

  subtitleIndexes.forEach((index, i) => {
    result[index] = sortedSubtitles[i];
  });

  return result;
}

export function extractSortedTextElements(
  elements: unknown,
): TemplateTextElement[] {
  if (!Array.isArray(elements)) return [];

  const parsed = removeDuplicateBasicInfo(elements.flatMap(toTextElements));

  return sortSubtitles(parsed);
}
