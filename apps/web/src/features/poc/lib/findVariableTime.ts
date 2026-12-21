/**
 * 변수에 연결된 요소가 잘 보이는 시점(초)을 찾는다.
 * 등장·퇴장 효과를 피하려고 요소가 속한 장면의 중간을 쓴다. 장면을 찾지 못하면 null이다.
 */
export function findVariableTime(
  templateDocument: Document,
  variableId: string,
): number | null {
  const id = CSS.escape(variableId);
  const scene = templateDocument
    .querySelector(`[data-var-text="${id}"], [data-var-src="${id}"]`)
    ?.closest("[data-start][data-duration]");
  if (!scene) return null;

  const start = Number(scene.getAttribute("data-start"));
  const duration = Number(scene.getAttribute("data-duration"));
  const time = start + duration / 2;

  return Number.isFinite(time) ? time : null;
}
