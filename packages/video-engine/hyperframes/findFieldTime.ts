import { parseDeclaration } from "./readInputFields";

/** 입력 항목에 연결된 요소를 모두 찾는다. */
export function findFieldElements(document: Document, fieldId: string) {
  return [
    ...document.querySelectorAll(
      `[data-var-text="${fieldId}"], [data-var-src="${fieldId}"]`,
    ),
  ];
}

/**
 * 입력 항목이 놓인 장면을 찾는다. 여러 장면에 나오면 첫 장면을 쓴다.
 * 최상위 요소는 영상 전체를 감싸 언제 나오는지 알려주지 않으므로 장면으로 보지 않는다.
 */
export function findFieldScene(document: Document, fieldId: string) {
  const root = document.querySelector("[data-composition-id]");

  return (
    findFieldElements(document, fieldId)
      .map((element) => element.closest("[data-start][data-duration]"))
      .find((scene) => scene !== null && scene !== root) ?? null
  );
}

/** 선언에 적힌 time을 그대로 읽는다. 적지 않았으면 undefined다. */
export function readDeclaredTime(document: Document, fieldId: string): unknown {
  const variables = parseDeclaration(document);
  if (typeof variables === "string") return undefined;

  const declared = variables.find(
    (variable): variable is { id: string; time?: unknown } =>
      typeof variable === "object" &&
      variable !== null &&
      "id" in variable &&
      variable.id === fieldId,
  );
  return declared?.time;
}

/**
 * 입력 항목이 나오는 시점(초)을 찾는다. 선언에 time이 있으면 그 값을 쓴다.
 * 없으면 장면의 중간을 쓴다. 등장·퇴장 효과 중에는 잘 보이지 않기 때문이다.
 * 어느 쪽으로도 알 수 없으면 null이다.
 */
export function findFieldTime(
  document: Document,
  fieldId: string,
): number | null {
  const declaredTime = readDeclaredTime(document, fieldId);
  if (typeof declaredTime === "number") return declaredTime;

  const scene = findFieldScene(document, fieldId);
  if (!scene) return null;

  const start = Number(scene.getAttribute("data-start"));
  const duration = Number(scene.getAttribute("data-duration"));
  const time = start + duration / 2;

  return Number.isFinite(time) ? time : null;
}
