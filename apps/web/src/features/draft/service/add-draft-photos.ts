import { randomUUID } from "crypto";

import { Prisma, prisma } from "@haru/db";

import {
  DraftNotEditableError,
  DraftNotFoundError,
  InvalidDraftPhotoError,
} from "@/features/draft/errors";
import { assertDraftPhotoPath } from "@/features/draft/lib/assertDraftPhotoPath";
import { assertValidPhotoFile } from "@/features/draft/lib/assertValidPhotoFile";
import { getPhotoFileExtension } from "@/features/draft/lib/getPhotoFileExtension";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { resolveEmptyPhotoLabels } from "@/features/draft/lib/resolveEmptyPhotoLabels";
import { selectAcceptablePhotos } from "@/features/draft/lib/selectAcceptablePhotos";
import { extractSortedPhotoElements } from "@/features/template/lib/extractSortedPhotoElements";

import { createDraftPhotoUploadUrl } from "./draft-photo-storage";
import { toDraftPhoto } from "./to-draft-photo";

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type PhotoFileMeta = {
  contentType: string;
  size: number;
};

type PhotoUpload = {
  path: string;
  token: string;
  label: string;
};

export async function createDraftPhotoUploadUrls(
  supabase: SupabaseClient,
  draftId: string,
  files: PhotoFileMeta[],
  currentUserId: string | null,
  targetLabel?: string,
): Promise<{ uploads: PhotoUpload[]; rejectedCount: number }> {
  files.forEach(assertValidPhotoFile);

  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: {
      template: { select: { elements: true } },
      photos: { select: { name: true } },
    },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.deletedAt) throw new DraftNotFoundError(draftId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const labels = extractSortedPhotoElements(draft.template.elements);
  const emptyLabels = resolveEmptyPhotoLabels(
    labels,
    draft.photos.map((photo) => photo.name),
    targetLabel,
  );
  const { accepted, rejectedCount } = selectAcceptablePhotos(
    files,
    labels.length,
    draft.photos.length,
  );

  // 슬롯은 위에서 이미 배정됐고 경로도 사진마다 다르므로, URL 발급은 동시에 요청한다.
  const uploads = await Promise.all(
    accepted.map(async (file, index): Promise<PhotoUpload> => {
      const label = emptyLabels[index];
      const path = `${draftId}/${randomUUID()}.${getPhotoFileExtension(file.contentType)}`;
      const { token } = await createDraftPhotoUploadUrl(supabase, path);

      return { path, token, label };
    }),
  );

  return { uploads, rejectedCount };
}

export async function confirmDraftPhotos(
  supabase: SupabaseClient,
  draftId: string,
  items: { path: string; label: string; crop: PhotoCrop }[],
  currentUserId: string | null,
): Promise<{ added: DraftPhoto[] }> {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: { template: { select: { elements: true } } },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.deletedAt) throw new DraftNotFoundError(draftId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const labels = extractSortedPhotoElements(draft.template.elements);

  // 일부만 저장되지 않도록 저장을 시작하기 전에 모두 확인한다.
  for (const { path, label } of items) {
    assertDraftPhotoPath(draftId, path);
    if (!labels.includes(label)) {
      throw new InvalidDraftPhotoError(`템플릿에 없는 라벨입니다: ${label}`);
    }
  }

  const added: DraftPhoto[] = [];

  for (const item of items) {
    try {
      const photo = await prisma.draftPhoto.create({
        data: {
          draftId,
          storagePath: item.path,
          name: item.label,
          position: labels.indexOf(item.label),
          crop: item.crop,
        },
      });

      added.push(await toDraftPhoto(supabase, photo));
    } catch (error) {
      // 정책: URL 발급 시점과 확정 시점 사이에 같은 라벨이 먼저 채워지면(동시 작업 등)
      // unique 제약 충돌이 나는데, 이 경우 그 사진만 조용히 건너뛰고 나머지는 계속 처리한다.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }

      throw error;
    }
  }

  return { added };
}
