import { isBasicInfoComplete } from "@/features/draft/lib/isBasicInfoComplete";
import { isLaterDraftStep } from "@/features/draft/lib/isLaterDraftStep";
import { extractClipElements } from "@/features/template/lib/extractClipElements";
import { extractPhotoElements } from "@/features/template/lib/extractPhotoElements";
import { extractTextElements } from "@/features/template/lib/extractTextElements";

import type { DraftSavedText, DraftStep } from "@/features/draft/types";

type Params = {
  lastStep: DraftStep;
  templateElements: unknown;
  texts: DraftSavedText[];
  photoNames: string[];
  // 채운 클립 자리 (findFilledClipNames)
  clipNames: string[];
};

// 정책: 기존 시안을 다시 열면 last_step으로 이동하되, 그 이전 단계에 필수 항목이 비어 있으면 필수 항목이 빈 첫 단계로 이동한다.
// 필수 항목은 기본정보 전체와 사진·클립 전체다. 자막은 필수가 아니다.
export function resolveDraftResumeStep({
  lastStep,
  templateElements,
  texts,
  photoNames,
  clipNames,
}: Params): DraftStep {
  if (
    isLaterDraftStep(lastStep, "basic_info") &&
    !isBasicInfoComplete(extractTextElements(templateElements), texts)
  ) {
    return "basic_info";
  }

  const filled = new Set([...photoNames, ...clipNames]);
  const isPhotosComplete = [
    ...extractPhotoElements(templateElements),
    ...extractClipElements(templateElements),
  ].every(({ id }) => filled.has(id));
  if (isLaterDraftStep(lastStep, "photos") && !isPhotosComplete) {
    return "photos";
  }

  return lastStep;
}
