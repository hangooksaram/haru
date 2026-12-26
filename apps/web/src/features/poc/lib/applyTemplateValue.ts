/**
 * 미리보기 안에서 변수에 연결된 요소를 직접 바꾼다.
 * HyperFrames의 data-var-* 연결은 로드할 때 한 번만 적용되어 이후 변경은 haru가 반영해야 한다.
 */
export function applyTemplateValue(
  templateDocument: Document,
  variableId: string,
  value: string,
) {
  const id = CSS.escape(variableId);

  templateDocument
    .querySelectorAll(`[data-var-text="${id}"]`)
    .forEach((element) => {
      element.textContent = value;
    });
  templateDocument
    .querySelectorAll(`[data-var-src="${id}"]`)
    .forEach((element) => {
      element.setAttribute("src", value);
    });
}
