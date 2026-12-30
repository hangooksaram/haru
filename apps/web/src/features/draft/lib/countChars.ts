const segmenter = new Intl.Segmenter();

// 공백을 포함해, 화면에 보이는 글자 하나를 1자로 센다. 이모지·결합 문자도 1자다.
export function countChars(text: string): number {
  return Array.from(segmenter.segment(text)).length;
}
