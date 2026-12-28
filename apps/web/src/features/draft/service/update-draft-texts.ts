import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftNotFoundError,
  InvalidDraftTextError,
} from "@/features/draft/errors";
import { assertDraftOwner } from "@/features/draft/lib/assertDraftOwner";
import { collapseBlankText } from "@/features/draft/lib/collapseBlankText";
import { countNonBlankChars } from "@/features/draft/lib/countNonBlankChars";
import { isLaterDraftStep } from "@/features/draft/lib/isLaterDraftStep";
import { resolveDraftTextElement } from "@/features/draft/lib/resolveDraftTextElement";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { extractSortedTextElements } from "@/features/template/lib/extractSortedTextElements";

import type { DraftStep, DraftTextInput } from "@/features/draft/types";

export async function updateDraftTexts(
  draftId: string,
  texts: DraftTextInput[],
  currentUserId: string | null,
  lastStep?: DraftStep,
): Promise<void> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId },
    include: { template: { select: { elements: true } } },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.deletedAt) throw new DraftNotFoundError(draftId);
  assertDraftOwner(draftId, draft.userId, currentUserId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const templateTextElements = extractSortedTextElements(
    draft.template.elements,
  );

  const resolved = texts.map((item) => {
    const matched = resolveDraftTextElement(
      item.type,
      item.name,
      templateTextElements,
    );

    if (!matched) {
      throw new InvalidDraftTextError("시안 템플릿에 없는 텍스트 요소입니다.");
    }

    if (
      matched.maxLength !== undefined &&
      countNonBlankChars(item.text) > matched.maxLength
    ) {
      throw new InvalidDraftTextError(
        `자막은 최대 ${matched.maxLength}자까지 입력할 수 있습니다.`,
      );
    }

    const trimmed = trimBlankText(item.text);

    if (matched.type === "기본정보" && trimmed === "") {
      throw new InvalidDraftTextError(
        "기본정보는 빈 값으로 저장할 수 없습니다.",
      );
    }

    return { name: matched.name, text: collapseBlankText(trimmed) };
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
