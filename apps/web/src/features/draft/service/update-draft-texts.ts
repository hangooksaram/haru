import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftNotFoundError,
  InvalidDraftTextError,
} from "@/features/draft/errors";
import { collapseBlankText } from "@/features/draft/lib/collapseBlankText";
import { countChars } from "@/features/draft/lib/countChars";
import { getTextMaxLength } from "@/features/draft/lib/getTextMaxLength";
import { isLaterDraftStep } from "@/features/draft/lib/isLaterDraftStep";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { extractTextElements } from "@/features/template/lib/extractTextElements";

import type { DraftSavedText, DraftStep } from "@/features/draft/types";

export async function updateDraftTexts(
  draftId: string,
  texts: DraftSavedText[],
  currentUserId: string | null,
  lastStep?: DraftStep,
): Promise<void> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: { template: { select: { elements: true } } },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const elementById = new Map(
    extractTextElements(draft.template.elements).map((element) => [
      element.id,
      element,
    ]),
  );

  const resolved = texts.map((item) => {
    const element = elementById.get(item.name);

    if (!element) {
      throw new InvalidDraftTextError("시안 템플릿에 없는 텍스트 요소입니다.");
    }

    const maxLength = getTextMaxLength(element);
    if (countChars(item.text) > maxLength) {
      throw new InvalidDraftTextError(
        `${element.label}은(는) 최대 ${maxLength}자까지 입력할 수 있습니다.`,
      );
    }

    const trimmed = trimBlankText(item.text);

    if (element.kind !== "caption" && trimmed === "") {
      throw new InvalidDraftTextError(
        "기본정보는 빈 값으로 저장할 수 없습니다.",
      );
    }

    return { name: element.id, text: collapseBlankText(trimmed) };
  });

  await prisma.draft.update({
    where: { id: draftId },
    data: {
      texts: resolved,
      // 정책: 다음 버튼으로 넘어갈 때 함께 받은 단계가 기존 last_step보다 뒤일 때만 갱신한다.
      ...(lastStep && isLaterDraftStep(lastStep, draft.lastStep)
        ? { lastStep }
        : {}),
    },
  });
}
