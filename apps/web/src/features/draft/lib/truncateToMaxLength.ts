import { isBlankSegment } from "@/features/draft/lib/countNonBlankChars";

const segmenter = new Intl.Segmenter();

// 공백을 뺀 글자 수가 maxLength자를 넘는 부분을 잘라낸다.
export function truncateToMaxLength(text: string, maxLength: number): string {
  let result = "";
  let count = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (!isBlankSegment(segment)) {
      if (count === maxLength) break;
      count += 1;
    }
    result += segment;
  }
  return result;
}
