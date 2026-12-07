import type { CreatomateElement, CreatomateLength } from "@/lib/creatomate";

// 크기를 알 수 없는 박스(예: 크기가 null인 composition)는 null로 둔다.
export type Box = { width: number | null; height: number | null };
export type Canvas = { width: number; height: number };

const LENGTH_PATTERN = /^\s*(-?\d+(?:\.\d+)?)\s*(px|%|vw|vh|vmin|vmax)?\s*$/;

// Creatomate 길이 값을 px로 바꾼다. 숫자는 px, %는 base 기준, vw·vh·vmin·vmax는 출력 캔버스 기준이다.
// 값이 없으면(undefined) Creatomate 기본값 100%를 적용한다. null(자동 크기)이나 읽을 수 없는 값은 null.
function resolveLength(
  value: CreatomateLength | undefined,
  base: number | null,
  canvas: Canvas,
): number | null {
  if (value === undefined) return base;
  if (value === null) return null;
  if (typeof value === "number") return value;

  const match = LENGTH_PATTERN.exec(value);
  if (!match) return null;

  const amount = Number(match[1]);
  switch (match[2]) {
    case undefined:
    case "px":
      return amount;
    case "%":
      return base === null ? null : (base * amount) / 100;
    case "vw":
      return (canvas.width * amount) / 100;
    case "vh":
      return (canvas.height * amount) / 100;
    case "vmin":
      return (Math.min(canvas.width, canvas.height) * amount) / 100;
    case "vmax":
      return (Math.max(canvas.width, canvas.height) * amount) / 100;
    default:
      return null;
  }
}

// 여백은 %를 쓸 수 없고 값이 없으면 0이다. 한쪽 여백(left_padding 등)이 x/y_padding보다 우선한다.
function resolvePadding(
  side: CreatomateLength | undefined,
  axis: CreatomateLength | undefined,
  canvas: Canvas,
): number {
  return resolveLength(side ?? axis ?? 0, null, canvas) ?? 0;
}

// composition 안쪽 요소의 %는 composition의 내부 박스(패딩 안쪽)를 기준으로 한다.
export function resolveCompositionInnerBox(
  composition: CreatomateElement,
  parentBox: Box,
  canvas: Canvas,
): Box {
  const width = resolveLength(composition.width, parentBox.width, canvas);
  const height = resolveLength(composition.height, parentBox.height, canvas);
  const left = resolvePadding(
    composition.left_padding,
    composition.x_padding,
    canvas,
  );
  const right = resolvePadding(
    composition.right_padding,
    composition.x_padding,
    canvas,
  );
  const top = resolvePadding(
    composition.top_padding,
    composition.y_padding,
    canvas,
  );
  const bottom = resolvePadding(
    composition.bottom_padding,
    composition.y_padding,
    canvas,
  );

  return {
    width: width === null ? null : width - left - right,
    height: height === null ? null : height - top - bottom,
  };
}

// 사진 요소의 ratio(가로÷세로). aspect_ratio가 있으면 그 값을, 없으면 width·height를 px로 환산해 계산한다.
// 구하지 못하면 null.
export function resolvePhotoRatio(
  element: CreatomateElement,
  parentBox: Box,
  canvas: Canvas,
): number | null {
  if (typeof element.aspect_ratio === "number" && element.aspect_ratio > 0) {
    return element.aspect_ratio;
  }

  const width = resolveLength(element.width, parentBox.width, canvas);
  const height = resolveLength(element.height, parentBox.height, canvas);
  if (width === null || height === null || width <= 0 || height <= 0) {
    return null;
  }

  return width / height;
}
