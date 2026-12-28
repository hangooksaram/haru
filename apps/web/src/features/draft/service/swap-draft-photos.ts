import { prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftNotFoundError,
  InvalidPhotoSwapError,
} from "@/features/draft/errors";
import { assertDraftOwner } from "@/features/draft/lib/assertDraftOwner";
import { computePhotoSwap } from "@/features/draft/lib/computePhotoSwap";
import { computeSwapAutoCrop } from "@/features/draft/lib/computeSwapAutoCrop";
import { extractSortedPhotoElements } from "@/features/template/lib/extractSortedPhotoElements";
import { extractTemplatePhotoElements } from "@/features/template/lib/extractTemplatePhotoElements";

import type { PhotoCrop } from "@/features/draft/types";
import type { Prisma } from "@haru/db";

export async function swapDraftPhotos(
  draftId: string,
  labelA: string,
  labelB: string,
  currentUserId: string | null,
): Promise<void> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId },
    include: {
      template: { select: { elements: true } },
      photos: { select: { id: true, name: true, crop: true } },
    },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.deletedAt) throw new DraftNotFoundError(draftId);
  assertDraftOwner(draftId, draft.userId, currentUserId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const labels = extractSortedPhotoElements(draft.template.elements);

  if (
    labelA === labelB ||
    !labels.includes(labelA) ||
    !labels.includes(labelB)
  ) {
    throw new InvalidPhotoSwapError("유효하지 않은 교체 대상입니다.");
  }

  const photoAtLabelA =
    draft.photos.find((photo) => photo.name === labelA) ?? null;
  const photoAtLabelB =
    draft.photos.find((photo) => photo.name === labelB) ?? null;

  const updates = computePhotoSwap(
    photoAtLabelA,
    photoAtLabelB,
    labelA,
    labelB,
  );

  if (updates.length === 0) return;

  // 정책: 맞바꾼 두 슬롯의 ratio가 다를 수 있으므로, 옮겨간 슬롯의 ratio로 다시 자동 크롭한다.
  const ratioByLabel = new Map(
    extractTemplatePhotoElements(draft.template.elements).map((element) => [
      element.name,
      element.ratio,
    ]),
  );

  function swappedCrop(
    photo: { crop: Prisma.JsonValue },
    from: string,
    to: string,
  ): PhotoCrop {
    return computeSwapAutoCrop(
      photo.crop as PhotoCrop,
      ratioByLabel.get(from)!,
      ratioByLabel.get(to)!,
    );
  }

  if (photoAtLabelA && photoAtLabelB) {
    // 유니크 제약(draftId, name) 충돌을 피하기 위해 임시 이름을 거쳐 교체한다.
    const temporaryName = `__swap_${photoAtLabelA.id}`;

    await prisma.$transaction([
      prisma.draftPhoto.update({
        where: { id: photoAtLabelA.id },
        data: { name: temporaryName },
      }),
      prisma.draftPhoto.update({
        where: { id: photoAtLabelB.id },
        data: {
          name: labelA,
          position: labels.indexOf(labelA),
          crop: swappedCrop(photoAtLabelB, labelB, labelA),
        },
      }),
      prisma.draftPhoto.update({
        where: { id: photoAtLabelA.id },
        data: {
          name: labelB,
          position: labels.indexOf(labelB),
          crop: swappedCrop(photoAtLabelA, labelA, labelB),
        },
      }),
    ]);

    return;
  }

  // 한쪽만 사진이 있으면 그 사진이 빈 슬롯으로 옮겨간다.
  const movingPhoto = (photoAtLabelA ?? photoAtLabelB)!;
  const from = photoAtLabelA ? labelA : labelB;
  const to = photoAtLabelA ? labelB : labelA;

  await prisma.$transaction(
    updates.map((update) =>
      prisma.draftPhoto.update({
        where: { id: update.id },
        data: {
          name: update.name,
          position: labels.indexOf(update.name),
          crop: swappedCrop(movingPhoto, from, to),
        },
      }),
    ),
  );
}
