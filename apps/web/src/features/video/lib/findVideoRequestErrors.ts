import { countChars } from "@/features/draft/lib/countChars";
import { getTextMaxLength } from "@/features/draft/lib/getTextMaxLength";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { extractPhotoElements } from "@/features/template/lib/extractPhotoElements";
import { extractTextElements } from "@/features/template/lib/extractTextElements";

import type { DraftSavedText } from "@/features/draft/types";

type Params = {
  templateElements: unknown;
  texts: DraftSavedText[];
  photoNames: string[];
};

// 시안 내용으로 영상을 제작할 수 없는 이유를 모두 찾는다. 없으면 빈 배열이다.
// 비어 있는 자막은 템플릿의 기본 문구로 제작하므로 이유로 보지 않는다.
export function findVideoRequestErrors({
  templateElements,
  texts,
  photoNames,
}: Params): string[] {
  const textElements = extractTextElements(templateElements);
  const photoElements = extractPhotoElements(templateElements);

  // 파일을 등록하지 않은 예전 템플릿에는 입력 항목이 없다.
  if (textElements.length + photoElements.length === 0) {
    return ["지금은 제작할 수 없는 템플릿입니다."];
  }

  const textByName = new Map(texts.map(({ name, text }) => [name, text]));
  const uploaded = new Set(photoNames);
  const errors: string[] = [];

  for (const element of textElements) {
    const text = textByName.get(element.id) ?? "";
    const maxLength = getTextMaxLength(element);

    if (element.kind !== "caption" && trimBlankText(text) === "") {
      errors.push(`기본정보를 입력해 주세요: ${element.label}`);
    }
    if (countChars(text) > maxLength) {
      errors.push(`최대 ${maxLength}자까지 입력할 수 있어요: ${element.label}`);
    }
  }

  const missingPhotoCount = photoElements.filter(
    ({ id }) => !uploaded.has(id),
  ).length;
  if (missingPhotoCount > 0) {
    errors.push(`사진 ${missingPhotoCount}장을 더 올려 주세요.`);
  }

  return errors;
}
