import { BLANK_CHARS } from "@/features/draft/constants";

const LEADING_BLANK = new RegExp(`^[${BLANK_CHARS}]+`);
const TRAILING_BLANK = new RegExp(`[${BLANK_CHARS}]+$`);

export function trimBlankText(text: string): string {
  return text.replace(LEADING_BLANK, "").replace(TRAILING_BLANK, "");
}
