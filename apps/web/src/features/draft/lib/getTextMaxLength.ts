import { BASIC_INFO_MAX_LENGTH } from "@/features/draft/constants";

import type { TemplateTextElement } from "@/features/template/types";

// 정책: 자막은 템플릿이 정한 글자 수까지, 기본정보는 공통 글자 수까지 입력할 수 있다.
export function getTextMaxLength(element: TemplateTextElement): number {
  return element.kind === "caption" ? element.maxLength : BASIC_INFO_MAX_LENGTH;
}
