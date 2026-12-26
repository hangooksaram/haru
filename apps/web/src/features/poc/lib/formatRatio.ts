const MAX_RATIO_HEIGHT = 20;

/** 가로 ÷ 세로 값을 "3:4" 형태로 바꾼다. 간단한 정수비가 없으면 "1.91:1"처럼 표시한다. */
export function formatRatio(ratio: number): string {
  for (let height = 1; height <= MAX_RATIO_HEIGHT; height += 1) {
    const width = Math.round(ratio * height);
    if (width > 0 && Math.abs(width / height - ratio) < 0.001) {
      return `${width}:${height}`;
    }
  }
  return `${ratio}:1`;
}
