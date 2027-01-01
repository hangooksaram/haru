// 구간이 영상 밖으로 나가지 않는 시작 시각을 구한다. 반올림하면 끝을 넘을 수 있어 0.01초 단위로 내린다.
export function clampClipStartTime(
  startTime: number,
  clipDuration: number,
  slotDuration: number,
): number {
  const latest = Math.max(0, clipDuration - slotDuration);
  const clamped = Math.min(latest, Math.max(0, startTime));

  return Math.floor(clamped * 100) / 100;
}
