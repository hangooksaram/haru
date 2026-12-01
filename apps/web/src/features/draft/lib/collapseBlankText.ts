import { BLANK_CHARS } from "@/features/draft/constants";

const CONSECUTIVE_BLANK = new RegExp(`[${BLANK_CHARS}]{2,}`, "g");

// 연속된 공백을 스페이스 하나로 합친다.
export function collapseBlankText(text: string): string {
  return text.replace(CONSECUTIVE_BLANK, " ");
}
