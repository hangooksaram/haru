// 유니코드 공백 문자(\s) + 화면에 보이지 않는 문자(제로폭 공백, 한글 채움 문자)
const CONSECUTIVE_BLANK = /[\s\u200b\u115f\u1160\u3164\uffa0]{2,}/g;

const segmenter = new Intl.Segmenter();

/** 공백을 포함해 센다. 이모지·결합 문자처럼 화면에 하나로 보이는 글자는 1자다. */
export function countChars(text: string) {
  return [...segmenter.segment(text)].length;
}

/** 연속된 공백을 하나로 합친다. 앞뒤 공백은 그대로 둔다. */
export function collapseBlanks(text: string) {
  return text.replace(CONSECUTIVE_BLANK, " ");
}

/**
 * 글에서 날짜를 읽어 유저가 고를 수 있는 형식으로 쓴 결과를 모두 돌려준다.
 * 형식은 apps/web의 DATE_TEXT_FORMATS와 같게 유지한다.
 */
function toSelectableDateTexts(text: string) {
  const numbers = text.match(/\d+/g)?.map(Number);
  if (numbers?.length !== 3) return [];

  const [a, b, c] = numbers as [number, number, number];
  const yearFirst = { year: a, month: b, day: c };
  const yearLast = { year: c, month: a, day: b };

  return [yearFirst, yearLast].flatMap(({ year, month, day }) => {
    const date = new Date(Date.UTC(year, month - 1, day));
    const isRealDate =
      year >= 1000 &&
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    if (!isRealDate) return [];

    const mm = String(month).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return [
      `${year}.${mm}.${dd}`,
      `${year}. ${month}. ${day}.`,
      `${year}년 ${month}월 ${day}일`,
      `${mm}.${dd}.${year}`,
    ];
  });
}

/** 유저가 고를 수 있는 날짜 형식으로 쓴 실제 날짜인지 확인한다. */
export function isSelectableDateText(text: string) {
  return toSelectableDateTexts(text).includes(text);
}

/** 고를 수 없는 형식의 날짜를 가장 비슷한 형식으로 바꾼다. 날짜를 읽지 못하면 null. */
export function suggestDateText(text: string) {
  const [dotted, , korean] = toSelectableDateTexts(text);
  return (text.includes("년") ? korean : dotted) ?? null;
}
