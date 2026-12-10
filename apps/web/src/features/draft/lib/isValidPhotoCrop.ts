import type { PhotoCrop } from "@/features/draft/types";

// 부동소수점 계산 오차로 x + width가 1을 살짝 넘는 경우를 허용한다.
const EPSILON = 1e-6;

function isFraction(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -EPSILON &&
    value <= 1 + EPSILON
  );
}

// 크롭 영역은 원본 크기 대비 비율(0~1)이고 원본 밖으로 나갈 수 없다.
export function isValidPhotoCrop(value: unknown): value is PhotoCrop {
  if (typeof value !== "object" || value === null) return false;

  const { x, y, width, height } = value as Record<string, unknown>;

  if (![x, y, width, height].every(isFraction)) return false;

  const crop = value as PhotoCrop;

  return (
    crop.width > 0 &&
    crop.height > 0 &&
    crop.x + crop.width <= 1 + EPSILON &&
    crop.y + crop.height <= 1 + EPSILON
  );
}
