// 공백 판정은 시안 텍스트 입력(apps/web의 BLANK_CHARS)과 같은 문자 집합을 쓴다.
// 유니코드 공백 문자(\s) + 화면에 보이지 않는 문자(제로폭 공백, 한글 채움 문자)
export const BLANK_CHARS = "\\s\\u200b\\u115f\\u1160\\u3164\\uffa0";

const segmenter = new Intl.Segmenter();
const BLANK_SEGMENT = new RegExp(`^[${BLANK_CHARS}]+$`);

// 글자 수는 공백을 빼고, 화면에 보이는 글자 하나를 1자로 센다. 이모지·결합 문자도 1자다.
export function countNonBlankChars(text: string): number {
  let count = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (!BLANK_SEGMENT.test(segment)) count += 1;
  }
  return count;
}
