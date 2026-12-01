import { BLANK_CHARS } from "@/features/draft/constants";

const segmenter = new Intl.Segmenter();
const BLANK_SEGMENT = new RegExp(`^[${BLANK_CHARS}]+$`);

export function isBlankSegment(segment: string): boolean {
  return BLANK_SEGMENT.test(segment);
}

// 글자 수는 공백을 빼고, 화면에 보이는 글자 하나를 1자로 센다. 이모지·결합 문자도 1자다.
export function countNonBlankChars(text: string): number {
  let count = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (!isBlankSegment(segment)) count += 1;
  }
  return count;
}
