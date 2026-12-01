// 화면에 보여줄 때는 name의 *와 그 뒤 글자 수 표기를 뺀다. (예: 자막_01*23 → 자막_01)
export function removeMaxLengthMark(name: string): string {
  const markIndex = name.indexOf("*");
  return markIndex === -1 ? name : name.slice(0, markIndex);
}
