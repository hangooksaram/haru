import { trimBlankText } from "@/features/draft/lib/trimBlankText";

import type { DraftSavedText } from "@/features/draft/types";
import type { TemplateTextElement } from "@/features/template/types";

// 템플릿의 기본정보가 모두 저장된 시안인지 판단한다. 저장된 텍스트 이름은 입력 항목 id다.
export function isBasicInfoComplete(
  elements: TemplateTextElement[],
  savedTexts: DraftSavedText[],
): boolean {
  const savedByName = new Map(savedTexts.map(({ name, text }) => [name, text]));

  return elements
    .filter((element) => element.kind !== "caption")
    .every(
      (element) => trimBlankText(savedByName.get(element.id) ?? "") !== "",
    );
}
