import {
  BLANK_CHARS,
  countNonBlankChars,
} from "@/features/template/lib/countNonBlankChars";

import type { CreatomateElement } from "@/lib/creatomate";
import type { TemplateElement } from "@/features/template/types";

// {{이름}} 또는 {{이름|기본값}}. 1번째 그룹이 이름이다.
const PLACEHOLDER_PATTERN = /\{\{\s*([^{}|]+?)\s*(?:\|[^{}]*)?\}\}/g;
const CONSECUTIVE_BLANK = new RegExp(`[${BLANK_CHARS}]{2,}`, "g");

// 가져오기를 거부해야 하는 요소가 있을 때 던진다. message는 어드민에게 그대로 보여준다.
export class InvalidTemplateElementError extends Error {}

type TextElement = CreatomateElement & { name: string; text: string };

type SubtitleElement = Extract<TemplateElement, { type: "자막" }>;

type PhotoElement = Extract<TemplateElement, { type: "image" }>;

// 기본정보는 dynamic이 아닌 텍스트 안의 {{placeholder}}로 정의하므로 함께 저장한다.
function isStorableText(element: CreatomateElement): element is TextElement {
  if (element.type !== "text") return false;
  if (element.name === undefined || element.text === undefined) return false;

  return (
    element.dynamic === true || extractPlaceholderNames(element.text).length > 0
  );
}

function extractPlaceholderNames(text: string): string[] {
  return Array.from(text.matchAll(PLACEHOLDER_PATTERN), ([, name]) => name);
}

// 자막 요소는 name을 처음 나오는 _ 기준으로 나눈 앞부분이 "자막"이다.
function isSubtitleName(name: string): boolean {
  const separatorIndex = name.indexOf("_");
  if (separatorIndex === -1) return false;

  return (
    name.slice(0, separatorIndex).normalize("NFC").replace(/\s+/g, "") ===
    "자막"
  );
}

// placeholder 하나가 기본정보 하나다. 화면에는 -를 공백으로 바꿔 보여준다.
function toBasicInfoElements(text: string): TemplateElement[] {
  return extractPlaceholderNames(text).map((name) => ({
    type: "기본정보",
    name,
    label: name.replace(/-/g, " "),
  }));
}

// 자막 name은 "자막_번호*최대 글자 수"다. (예: 자막_05*22 → 번호 "05", 최대 글자 수 "22")
function splitSubtitleName(name: string): {
  number: string;
  maxLengthDigits: string;
} {
  const body = name.slice(name.indexOf("_") + 1);
  const markIndex = body.indexOf("*");
  if (markIndex === -1) return { number: body, maxLengthDigits: "" };

  return {
    number: body.slice(0, markIndex),
    maxLengthDigits: body.slice(markIndex + 1),
  };
}

// 화면 이름은 *와 최대 글자 수를 빼고 _를 공백으로 바꾼다. (예: 자막_05*22 → 자막 05)
function toSubtitleElement(element: TextElement): SubtitleElement {
  const { name } = element;
  const { number, maxLengthDigits } = splitSubtitleName(name);

  if (!/^\d+$/.test(number)) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${name}"의 이름에 번호(_숫자)가 없습니다.`,
    );
  }

  const maxLength = Number(maxLengthDigits);
  if (!/^\d+$/.test(maxLengthDigits) || maxLength <= 0) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${name}"의 이름에 최대 글자 수(*숫자)가 없습니다.`,
    );
  }

  // 기본 문구는 연속된 공백을 하나로 합쳐 저장한다. 앞뒤 공백은 그대로 둔다.
  const text = element.text.replace(CONSECUTIVE_BLANK, " ");
  if (countNonBlankChars(text) > maxLength) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${name}"의 기본 문구가 최대 글자 수(${maxLength}자)를 넘습니다.`,
    );
  }

  return { type: "자막", name, label: `자막 ${number}`, text, maxLength };
}

function toTextElements(element: TextElement): TemplateElement[] {
  const isSubtitle = isSubtitleName(element.name);
  const basicInfo = toBasicInfoElements(element.text);

  if (isSubtitle && basicInfo.length > 0) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${element.name}"에 {{placeholder}}가 있습니다.`,
    );
  }
  if (basicInfo.length > 0) return basicInfo;
  if (isSubtitle) return [toSubtitleElement(element)];

  return [
    { type: "무시됨", id: element.id, name: element.name, text: element.text },
  ];
}

// 사진 name은 처음 나오는 _ 기준으로 "그룹_칸"이다. (예: 아기돌사진_01) _가 없으면 칸 이름이 없다.
function splitPhotoName(name: string): { group: string; slot: string | null } {
  const separatorIndex = name.indexOf("_");
  if (separatorIndex === -1) return { group: name, slot: null };

  return {
    group: name.slice(0, separatorIndex),
    slot: name.slice(separatorIndex + 1),
  };
}

// 화면에는 그룹 이름만 보여준다. -는 공백으로 바꾼다. (예: 인트로-사진_01 → 인트로 사진)
function toPhotoElement(
  element: CreatomateElement,
  name: string,
): PhotoElement {
  return {
    type: "image",
    id: element.id,
    name,
    source: element.source,
    group: splitPhotoName(name).group.replace(/-/g, " "),
  };
}

// composition은 중첩될 수 있으므로 안쪽 요소까지 재귀적으로 탐색해 평평한 배열로 만든다.
// video/audio/shape/composition 자체는 고정 요소이므로 저장하지 않는다.
function flattenElements(elements: CreatomateElement[]): TemplateElement[] {
  const result: TemplateElement[] = [];

  for (const element of elements) {
    if (
      element.dynamic &&
      element.type === "image" &&
      element.name !== undefined
    ) {
      result.push(toPhotoElement(element, element.name));
    } else if (isStorableText(element)) {
      result.push(...toTextElements(element));
    } else if (element.type === "composition" && element.elements) {
      result.push(...flattenElements(element.elements));
    }
  }

  return result;
}

// 같은 placeholder가 여러 요소에 있으면 입력 하나로 모든 위치에 들어가므로 처음 것만 남긴다.
function removeDuplicateBasicInfo(
  elements: TemplateElement[],
): TemplateElement[] {
  const seen = new Set<string>();

  return elements.filter((element) => {
    if (element.type !== "기본정보") return true;
    if (seen.has(element.name)) return false;
    seen.add(element.name);
    return true;
  });
}

function subtitleNumber(element: SubtitleElement): number {
  return Number(splitSubtitleName(element.name).number);
}

// 자막은 자막끼리 번호 오름차순으로 정렬하고, 나머지 요소는 원래 자리를 유지한다.
function sortSubtitles(elements: TemplateElement[]): TemplateElement[] {
  const result = [...elements];
  const subtitleIndexes = result
    .map((_, index) => index)
    .filter((index) => result[index].type === "자막");
  const subtitles = subtitleIndexes.map(
    (index) => result[index] as SubtitleElement,
  );

  const seenNumbers = new Set<number>();
  for (const subtitle of subtitles) {
    const number = subtitleNumber(subtitle);
    if (seenNumbers.has(number)) {
      throw new InvalidTemplateElementError(
        `자막 번호 ${number}이(가) 여러 요소에 중복됩니다.`,
      );
    }
    seenNumbers.add(number);
  }

  subtitles.sort((a, b) => subtitleNumber(a) - subtitleNumber(b));
  subtitleIndexes.forEach((index, i) => {
    result[index] = subtitles[i];
  });

  return result;
}

function photoSlotNumber(element: PhotoElement): number {
  return Number(splitPhotoName(element.name).slot);
}

// 같은 그룹의 칸이 모두 숫자면 번호 오름차순으로, 아니면 원래 순서대로 둔다.
function sortPhotoSlots(slots: PhotoElement[]): PhotoElement[] {
  const allNumeric = slots.every((slot) =>
    /^\d+$/.test(splitPhotoName(slot.name).slot ?? ""),
  );
  if (!allNumeric) return slots;

  return [...slots].sort((a, b) => photoSlotNumber(a) - photoSlotNumber(b));
}

// 사진은 그룹(name의 첫 _ 앞)끼리 모아 그룹이 처음 나온 순서로 정렬하고, 나머지 요소는 원래 자리를 유지한다.
function arrangePhotos(elements: TemplateElement[]): TemplateElement[] {
  const result = [...elements];
  const photoIndexes = result
    .map((_, index) => index)
    .filter((index) => result[index].type === "image");
  const photos = photoIndexes.map((index) => result[index] as PhotoElement);

  const seenNames = new Set<string>();
  const groups = new Map<string, PhotoElement[]>();
  for (const photo of photos) {
    if (seenNames.has(photo.name)) {
      throw new InvalidTemplateElementError(
        `사진 요소 이름 "${photo.name}"이(가) 여러 요소에 중복됩니다.`,
      );
    }
    seenNames.add(photo.name);

    const { group } = splitPhotoName(photo.name);
    groups.set(group, [...(groups.get(group) ?? []), photo]);
  }

  const arranged = [...groups.values()].flatMap((slots) =>
    sortPhotoSlots(slots),
  );
  photoIndexes.forEach((index, i) => {
    result[index] = arranged[i];
  });

  return result;
}

export function extractTemplateElements(
  elements: CreatomateElement[],
): TemplateElement[] {
  return arrangePhotos(
    sortSubtitles(removeDuplicateBasicInfo(flattenElements(elements))),
  );
}
