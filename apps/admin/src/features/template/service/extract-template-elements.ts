import {
  BLANK_CHARS,
  countNonBlankChars,
} from "@/features/template/lib/countNonBlankChars";
import {
  resolveCompositionInnerBox,
  resolvePhotoRatio,
} from "@/features/template/lib/photo-ratio";

import type { CreatomateElement } from "@/lib/creatomate";
import type { Box, Canvas } from "@/features/template/lib/photo-ratio";
import type { PhotoFit, TemplateElement } from "@/features/template/types";

const PLACEHOLDER_PATTERN = /\{\{[^{}]+\}\}/;
const CONSECUTIVE_BLANK = new RegExp(`[${BLANK_CHARS}]{2,}`, "g");

// 가져오기를 거부해야 하는 요소가 있을 때 던진다. message는 어드민에게 그대로 보여준다.
export class InvalidTemplateElementError extends Error {}

// 기본정보는 dynamic이 아닌 텍스트 안의 {{placeholder}}로 정의하므로 함께 저장한다.
function isStorableText(
  element: CreatomateElement,
): element is CreatomateElement & { name: string; text: string } {
  if (element.type !== "text") return false;
  if (element.name === undefined || element.text === undefined) return false;

  return element.dynamic === true || PLACEHOLDER_PATTERN.test(element.text);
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

// name의 * 뒤 숫자를 최대 글자 수로 읽는다. (예: 자막_01*23 → 23) 양의 정수가 아니면 null.
function parseMaxLength(name: string): number | null {
  const markIndex = name.indexOf("*");
  if (markIndex === -1) return null;

  const digits = name.slice(markIndex + 1);
  if (!/^\d+$/.test(digits)) return null;

  const maxLength = Number(digits);
  return maxLength > 0 ? maxLength : null;
}

// 자막만 최대 글자 수가 있다. 기본정보 요소의 name에는 *가 없다.
function toTextElement(
  element: CreatomateElement & { name: string; text: string },
): TemplateElement {
  // 기본 문구는 연속된 공백을 하나로 합쳐 저장한다. 앞뒤 공백은 그대로 둔다.
  const text = element.text.replace(CONSECUTIVE_BLANK, " ");
  const base = {
    id: element.id,
    name: element.name,
    type: "text" as const,
    text,
  };
  if (!isSubtitleName(element.name)) return base;

  const maxLength = parseMaxLength(element.name);
  if (maxLength === null) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${element.name}"의 이름에 최대 글자 수(*숫자)가 없습니다.`,
    );
  }
  if (countNonBlankChars(text) > maxLength) {
    throw new InvalidTemplateElementError(
      `자막 요소 "${element.name}"의 기본 문구가 최대 글자 수(${maxLength}자)를 넘습니다.`,
    );
  }

  return { ...base, maxLength };
}

// fit 값이 없으면 Creatomate 기본값인 cover로 저장한다.
function toPhotoFit(fit: string | undefined): PhotoFit {
  return fit === "contain" || fit === "fill" ? fit : "cover";
}

function toPhotoElement(
  element: CreatomateElement & { name: string },
  parentBox: Box,
  canvas: Canvas,
): TemplateElement {
  const ratio = resolvePhotoRatio(element, parentBox, canvas);
  if (ratio === null) {
    throw new InvalidTemplateElementError(`${element.name}: ratio 없음`);
  }

  return {
    id: element.id,
    name: element.name,
    type: "image",
    source: element.source,
    ratio,
    fit: toPhotoFit(element.fit),
  };
}

function collectElements(
  elements: CreatomateElement[],
  parentBox: Box,
  canvas: Canvas,
): TemplateElement[] {
  const result: TemplateElement[] = [];

  for (const element of elements) {
    if (
      element.dynamic &&
      element.type === "image" &&
      element.name !== undefined
    ) {
      result.push(
        toPhotoElement({ ...element, name: element.name }, parentBox, canvas),
      );
    } else if (isStorableText(element)) {
      result.push(toTextElement(element));
    } else if (element.type === "composition" && element.elements) {
      const innerBox = resolveCompositionInnerBox(element, parentBox, canvas);
      result.push(...collectElements(element.elements, innerBox, canvas));
    }
  }

  return result;
}

// composition은 중첩될 수 있으므로 안쪽 요소까지 재귀적으로 탐색해 평평한 배열로 만든다.
// video/audio/shape/composition 자체는 고정 요소이므로 저장하지 않는다.
// canvas: 출력 캔버스 크기(px). 사진 요소의 ratio를 구할 때 기준이 된다.
export function extractTemplateElements(
  elements: CreatomateElement[],
  canvas: Canvas,
): TemplateElement[] {
  return collectElements(elements, canvas, canvas);
}
