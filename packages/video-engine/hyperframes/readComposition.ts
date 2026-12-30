import type { AspectRatio, TemplateViolation } from "../types";

const ASPECT_RATIOS: Record<AspectRatio, number> = {
  "16:9": 16 / 9,
  "9:16": 9 / 16,
  "1:1": 1,
};

function readNumber(element: Element | null, attribute: string) {
  const value = element?.getAttribute(attribute)?.trim();
  // Number("")는 0이라 값이 없는 것과 구분한다.
  return value ? Number(value) : NaN;
}

function findRoot(document: Document) {
  return document.querySelector("[data-composition-id]");
}

/** 최상위 요소의 크기에서 화면 비율을 읽는다. */
export function readAspectRatio(
  document: Document,
): AspectRatio | TemplateViolation {
  const root = findRoot(document);
  const width = readNumber(root, "data-width");
  const height = readNumber(root, "data-height");
  if (!(width > 0 && height > 0)) {
    return { reason: "최상위 요소에 data-width와 data-height가 없습니다." };
  }

  const names = Object.keys(ASPECT_RATIOS) as AspectRatio[];
  return (
    names.find((name) => ASPECT_RATIOS[name] === width / height) ?? {
      reason: `화면 크기가 ${width}×${height}입니다. 16:9, 9:16, 1:1 중 하나여야 합니다.`,
    }
  );
}

/** 최상위 요소에서 영상 길이와 썸네일 시점을 읽는다. */
export function readTiming(document: Document) {
  const root = findRoot(document);
  const duration = readNumber(root, "data-duration");
  const snapshotTime = readNumber(root, "data-snapshot-time");
  const hasDuration = Number.isFinite(duration) && duration > 0;
  const hasSnapshotTime = Number.isFinite(snapshotTime) && snapshotTime >= 0;
  const violations: TemplateViolation[] = [];

  if (!hasDuration) {
    violations.push({
      reason: "최상위 요소에 영상 길이(data-duration)가 없습니다.",
    });
  }
  if (!hasSnapshotTime) {
    violations.push({
      reason: "최상위 요소에 썸네일 시점(data-snapshot-time)이 없습니다.",
    });
  }
  if (hasDuration && hasSnapshotTime && snapshotTime > duration) {
    violations.push({
      reason: `썸네일 시점(${snapshotTime}초)이 영상 길이(${duration}초)를 넘습니다.`,
    });
  }
  return { duration, snapshotTime, violations };
}
