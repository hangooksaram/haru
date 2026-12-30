const segmenter = new Intl.Segmenter();

// maxLength자를 넘는 부분을 잘라낸다. 글자를 세는 기준은 countChars와 같다.
export function truncateToMaxLength(text: string, maxLength: number): string {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
    .slice(0, maxLength)
    .join("");
}
