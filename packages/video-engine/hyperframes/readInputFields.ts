import { readClipSlot } from "./readClipSlot";
import {
  collapseBlanks,
  countChars,
  isSelectableDateText,
  suggestDateText,
} from "./text";

import { BASIC_INFO_MAX_LENGTH } from "../types";

import type {
  DeclaredField,
  InputField,
  InputFieldKind,
  TemplateViolation,
} from "../types";

type InputFieldsResult = {
  inputFields: InputField[];
  violations: TemplateViolation[];
};

export const DECLARATION = "data-composition-variables";
const ID_CHARS = /^[a-z0-9_-]+$/;
const STRING_ID = /^(caption|info|date|clip)_/;
const CAPTION_ID = /^caption_[1-9]\d*$/;
const INFO_OR_DATE_ID = /^(info|date)_[a-z0-9-]+$/;
const CLIP_ID = /^clip_[1-9]\d*$/;
const PHOTO_ID = /^([a-z0-9-]+)_[1-9]\d*$/;

function isFilledString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isPositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** 선언 배열을 읽는다. 읽을 수 없으면 이유를 돌려준다. */
export function parseDeclaration(document: Document): unknown[] | string {
  const declaration = document.documentElement.getAttribute(DECLARATION);
  if (declaration === null) return `<html>에 ${DECLARATION} 선언이 없습니다.`;

  try {
    const parsed: unknown = JSON.parse(declaration);
    return Array.isArray(parsed)
      ? parsed
      : `${DECLARATION} 선언이 배열이 아닙니다.`;
  } catch {
    return `${DECLARATION} 선언이 올바른 JSON이 아닙니다.`;
  }
}

/** 선언 하나를 입력 항목으로 바꾼다. 규칙을 어기면 이유를 모두 돌려준다. */
function toInputField(
  document: Document,
  variable: Record<string, unknown>,
  id: string,
): InputField | string[] {
  const { type, label, default: defaultValue, maxLength, ratio } = variable;
  const reasons: string[] = [];

  if (!ID_CHARS.test(id)) {
    reasons.push("id에는 영문 소문자, 숫자, -, _만 쓸 수 있습니다.");
  }
  if (!isFilledString(label)) reasons.push("label이 없습니다.");
  if (!isFilledString(defaultValue)) reasons.push("default가 없습니다.");

  const base = {
    id,
    label: isFilledString(label) ? label : "",
    defaultValue: isFilledString(defaultValue) ? defaultValue : "",
  };
  let field: InputField | null = null;

  if (type === "image") {
    const group = PHOTO_ID.exec(id)?.[1];
    if (STRING_ID.test(id)) {
      reasons.push("caption_, info_, date_, clip_은 사진에 쓸 수 없습니다.");
    } else if (!group) {
      reasons.push("사진 id는 종류_번호 형식이어야 합니다.");
    }
    if (!isPositive(ratio)) {
      reasons.push("ratio(가로÷세로)가 없거나 0보다 큰 숫자가 아닙니다.");
    } else if (group) {
      field = { ...base, kind: "photo", group, ratio };
    }
  } else if (type !== "string") {
    reasons.push("type은 string 또는 image여야 합니다.");
  } else if (id.startsWith("caption_")) {
    const text = collapseBlanks(base.defaultValue);
    if (!CAPTION_ID.test(id)) {
      reasons.push("자막 id는 caption_번호 형식이어야 합니다.");
    }
    if (!isPositive(maxLength) || !Number.isInteger(maxLength)) {
      reasons.push("maxLength가 없거나 양의 정수가 아닙니다.");
    } else if (countChars(text) > maxLength) {
      reasons.push(
        `기본 문구가 ${countChars(text)}자로, 최대 글자 수 ${maxLength}자를 넘습니다.`,
      );
    } else {
      field = { ...base, defaultValue: text, kind: "caption", maxLength };
    }
  } else if (id.startsWith("clip_")) {
    const { duration, reasons: slotReasons } = readClipSlot(document, id);
    if (!CLIP_ID.test(id)) {
      reasons.push("클립 id는 clip_번호 형식이어야 합니다.");
    }
    if (!isPositive(ratio)) {
      reasons.push("ratio(가로÷세로)가 없거나 0보다 큰 숫자가 아닙니다.");
    }
    reasons.push(...slotReasons);
    if (isPositive(ratio) && duration !== null) {
      field = { ...base, kind: "clip", ratio, duration };
    }
  } else if (STRING_ID.test(id)) {
    const kind = id.startsWith("date_") ? "date" : "info";
    const text = collapseBlanks(base.defaultValue);
    if (!INFO_OR_DATE_ID.test(id)) {
      reasons.push(`${kind}_ 뒤에는 영문 소문자, 숫자, -만 쓸 수 있습니다.`);
    }
    if (maxLength !== undefined) {
      reasons.push("maxLength는 자막에만 적습니다.");
    }
    if (
      kind === "date" &&
      base.defaultValue &&
      !isSelectableDateText(base.defaultValue)
    ) {
      reasons.push(
        "default가 유저가 고를 수 있는 날짜 형식이 아닙니다. (예: 2026년 5월 3일)",
      );
    }
    if (kind === "info" && countChars(text) > BASIC_INFO_MAX_LENGTH) {
      reasons.push(
        `기본값이 ${countChars(text)}자로, 기본정보의 최대 글자 수 ${BASIC_INFO_MAX_LENGTH}자를 넘습니다.`,
      );
    }
    field = { ...base, defaultValue: text, kind };
  } else {
    reasons.push(
      "string 항목의 id는 caption_, info_, date_, clip_ 중 하나로 시작합니다.",
    );
  }

  return field && reasons.length === 0 ? field : reasons;
}

function findDuplicates(ids: string[]) {
  return new Set(ids.filter((id, index) => ids.indexOf(id) !== index));
}

/** 같은 종류의 사진은 label을 그룹 이름으로 쓰므로 서로 같아야 한다. */
function findLabelViolations(inputFields: InputField[]): TemplateViolation[] {
  const labelsByGroup = new Map<string, Set<string>>();
  for (const field of inputFields) {
    if (field.kind !== "photo") continue;
    const labels = labelsByGroup.get(field.group) ?? new Set();
    labelsByGroup.set(field.group, labels.add(field.label));
  }

  return [...labelsByGroup]
    .filter(([, labels]) => labels.size > 1)
    .map(([group, labels]) => ({
      target: group,
      reason: `같은 종류의 사진인데 label이 서로 다릅니다: ${[...labels].join(", ")}`,
    }));
}

/** 선언한 id와 HTML 요소에 연결한 id가 서로 빠짐없이 맞는지 확인한다. */
function findBindingViolations(
  document: Document,
  attribute: "data-var-text" | "data-var-src",
  declaredIds: string[],
): TemplateViolation[] {
  const elements = [...document.querySelectorAll(`[${attribute}]`)];
  const boundIds = new Set(
    elements.map((element) => element.getAttribute(attribute)?.trim() ?? ""),
  );
  const kind = attribute === "data-var-text" ? "텍스트로" : "사진이나 클립으로";

  return [
    ...declaredIds
      .filter((id) => !boundIds.has(id))
      .map((id) => ({
        target: id,
        reason: `선언했지만 ${attribute}로 연결한 요소가 없습니다.`,
      })),
    ...[...boundIds]
      .filter((id) => !declaredIds.includes(id))
      .map((id) => ({
        target: id || undefined,
        reason: `${attribute}로 연결했지만 ${kind} 선언하지 않았습니다.`,
      })),
  ];
}

/** 사진은 <img>에, 클립은 <video>에 연결했는지 확인한다. */
function findSourceTagViolations(document: Document): TemplateViolation[] {
  return [...document.querySelectorAll("[data-var-src]")].flatMap((element) => {
    const id = element.getAttribute("data-var-src")?.trim() ?? "";
    const isClip = id.startsWith("clip_");
    if (element.tagName.toLowerCase() === (isClip ? "video" : "img")) return [];

    return [
      {
        target: id || undefined,
        reason: isClip
          ? "클립은 <video>에만 연결할 수 있습니다."
          : "사진은 <img>에만 연결할 수 있습니다.",
      },
    ];
  });
}

/** <html>의 선언에서 입력 항목을 읽고, 표기 규칙 위반을 모두 찾는다. */
export function readInputFields(document: Document): InputFieldsResult {
  const variables = parseDeclaration(document);
  if (typeof variables === "string") {
    return { inputFields: [], violations: [{ reason: variables }] };
  }

  const inputFields: InputField[] = [];
  const violations: TemplateViolation[] = [];
  const textIds: string[] = [];
  // data-var-src로 연결하는 사진과 클립
  const sourceIds: string[] = [];

  variables.forEach((variable: unknown, index) => {
    const isObject = typeof variable === "object" && variable !== null;
    const id = isObject && "id" in variable ? variable.id : undefined;
    if (!isObject || !isFilledString(id)) {
      violations.push({ reason: `${index + 1}번째 선언에 id가 없습니다.` });
      return;
    }

    const declared = variable as Record<string, unknown>;
    const isSource = declared.type === "image" || id.startsWith("clip_");
    (isSource ? sourceIds : textIds).push(id);

    const result = toInputField(document, declared, id);
    if (Array.isArray(result)) {
      violations.push(...result.map((reason) => ({ target: id, reason })));
    } else {
      inputFields.push(result);
    }
  });

  for (const id of findDuplicates([...textIds, ...sourceIds])) {
    violations.push({ target: id, reason: "id가 겹칩니다." });
  }

  violations.push(
    ...findLabelViolations(inputFields),
    ...findBindingViolations(document, "data-var-text", textIds),
    ...findBindingViolations(document, "data-var-src", sourceIds),
    ...findSourceTagViolations(document),
  );
  return { inputFields, violations };
}

function readKind({ id, type }: Record<string, unknown>) {
  if (type === "image") return "photo";
  const prefix = typeof id === "string" ? STRING_ID.exec(id)?.[1] : undefined;
  return (prefix as InputFieldKind | undefined) ?? null;
}

/** 규칙을 어긴 항목까지 선언에 적힌 그대로 읽는다. 등록하기 전에 고칠 때 쓴다. */
export function readDeclaredFields(document: Document): DeclaredField[] {
  const variables = parseDeclaration(document);
  if (typeof variables === "string") return [];

  return variables.flatMap((variable, index) => {
    if (typeof variable !== "object" || variable === null) return [];

    const declared = variable as Record<string, unknown>;
    const id = isFilledString(declared.id) ? declared.id : "";
    const kind = readKind(declared);
    const defaultValue = isFilledString(declared.default)
      ? declared.default
      : "";
    const needsDate = kind === "date" && !isSelectableDateText(defaultValue);

    return {
      index,
      id,
      kind,
      group: kind === "photo" ? (PHOTO_ID.exec(id)?.[1] ?? null) : null,
      label: isFilledString(declared.label) ? declared.label : "",
      defaultValue,
      maxLength:
        typeof declared.maxLength === "number" ? declared.maxLength : null,
      suggestedDefault: needsDate ? suggestDateText(defaultValue) : null,
    };
  });
}
