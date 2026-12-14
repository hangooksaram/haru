import { format, isValid, parse } from "date-fns";

// 기본정보 중 이름에 이 단어가 들어간 요소는 달력으로 입력받는다.
const DATE_ELEMENT_KEYWORD = "날짜";

// 유저가 고를 수 있는 날짜 표시 형식. 첫 번째가 기본값이다. (date-fns 형식 문자열)
export const DATE_TEXT_FORMATS = [
  "yyyy.MM.dd",
  "yyyy. M. d.",
  "yyyy년 M월 d일",
  "MM.dd.yyyy",
] as const;

export type DateTextFormat = (typeof DATE_TEXT_FORMATS)[number];

export const DEFAULT_DATE_TEXT_FORMAT: DateTextFormat = DATE_TEXT_FORMATS[0];

export function isDateElementName(name: string): boolean {
  return name.normalize("NFC").includes(DATE_ELEMENT_KEYWORD);
}

export function formatDateText(date: Date, dateFormat: DateTextFormat): string {
  return format(date, dateFormat);
}

// 저장된 문자열이 어느 형식으로 만든 것인지 되찾는다. 직접 입력했던 값처럼 맞는 형식이 없으면 null.
export function parseDateText(
  text: string,
): { date: Date; dateFormat: DateTextFormat } | null {
  for (const dateFormat of DATE_TEXT_FORMATS) {
    const date = parse(text, dateFormat, new Date());
    // parse는 자릿수가 달라도 읽어내므로, 다시 같은 문자열이 나오는 경우만 인정한다.
    if (isValid(date) && format(date, dateFormat) === text) {
      return { date, dateFormat };
    }
  }

  return null;
}
