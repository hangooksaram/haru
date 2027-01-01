import {
  findFieldElements,
  findFieldTime,
  readDeclaredTime,
} from "./findFieldTime";
import { readDeclaredFields } from "./readInputFields";

import type { InputFieldKind, TemplateViolation } from "../types";

const PREVIEWED_KINDS = new Set<InputFieldKind>(["photo", "caption", "clip"]);

function findReason(document: Document, fieldId: string, duration: number) {
  const declaredTime = readDeclaredTime(document, fieldId);
  if (declaredTime !== undefined && typeof declaredTime !== "number") {
    return "time은 숫자(초)로 적습니다.";
  }

  const time = findFieldTime(document, fieldId);
  if (time === null) {
    return "등장 시점을 알 수 없습니다. 장면 안에 두거나 선언에 time(초)을 적어 주세요.";
  }
  // 영상 길이를 읽지 못했으면 NaN이라 비교하지 않는다. 길이가 없다는 위반은 따로 알린다.
  if (time < 0 || time >= duration) {
    return `등장 시점(${time}초)이 영상 길이(${duration}초)를 벗어납니다.`;
  }
  return null;
}

/**
 * 유저가 선택하면 미리보기가 이동하는 사진, 자막, 클립의 등장 시점을 알 수 있는지 확인한다.
 * 기본정보와 날짜는 영상 여러 곳에 들어가 대표 위치가 없고, 입력할 때 미리보기를 보여주지 않으므로 제외한다.
 */
export function findFieldTimeViolations(
  document: Document,
  duration: number,
): TemplateViolation[] {
  const ids = new Set(
    readDeclaredFields(document)
      .filter(({ kind }) => kind !== null && PREVIEWED_KINDS.has(kind))
      .map(({ id }) => id),
  );

  return [...ids].flatMap((id) => {
    // 연결한 요소가 없다는 위반은 입력 항목 표기 검사가 알린다.
    if (findFieldElements(document, id).length === 0) return [];

    const reason = findReason(document, id, duration);
    return reason === null ? [] : [{ target: id, reason }];
  });
}
