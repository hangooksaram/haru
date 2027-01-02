import { randomUUID } from "crypto";

import { prisma } from "@haru/db";

import {
  DraftClipNotFoundError,
  DraftNotEditableError,
  DraftNotFoundError,
  InvalidDraftClipError,
} from "@/features/draft/errors";
import { assertDraftClipPath } from "@/features/draft/lib/assertDraftClipPath";
import { assertValidClipFile } from "@/features/draft/lib/assertValidClipFile";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { extractClipElements } from "@/features/template/lib/extractClipElements";

import {
  createDraftClipUploadUrl,
  deleteDraftClipFilesSafely,
  getDraftClipFileMeta,
} from "./draft-clip-storage";
import { toDraftClip } from "./to-draft-clip";

import type { DraftClip } from "@/features/draft/types";

import type { ClipTrimJob } from "./trim-draft-clip";

type SavedClip = {
  clip: DraftClip;
  // 응답을 보낸 뒤 실행할 자르기 작업
  trimJob: ClipTrimJob;
};

export async function createClipUploadUrl(
  draftId: string,
  name: string,
  file: { contentType: string; size: number },
  currentUserId: string | null,
): Promise<{ path: string; uploadUrl: string }> {
  assertValidClipFile(file);
  await findEditableClipSlot(draftId, name, currentUserId);

  const extension = file.contentType === "video/quicktime" ? "mov" : "mp4";
  const path = `${draftId}/original/${randomUUID()}.${extension}`;

  return { path, uploadUrl: await createDraftClipUploadUrl(path, file) };
}

// 올린 클립을 저장한다. 이미 클립이 있으면 교체한다.
export async function saveDraftClip(
  draftId: string,
  name: string,
  { path, startTime }: { path: string; startTime: number },
  currentUserId: string | null,
): Promise<SavedClip> {
  const { slot, savedClip } = await findEditableClipSlot(
    draftId,
    name,
    currentUserId,
  );

  assertDraftClipPath(draftId, path);

  const file = await getDraftClipFileMeta(path);
  if (!file) throw new InvalidDraftClipError(`올린 파일이 없습니다: ${path}`);
  assertValidClipFile(file);

  const trimmedStoragePath = createTrimmedPath(draftId);
  const data = {
    storagePath: path,
    startTime,
    trimmedStoragePath,
    trimStatus: "trimming",
  } as const;
  const row = await prisma.draftClip.upsert({
    where: { draftId_name: { draftId, name } },
    create: { draftId, name, ...data },
    update: data,
  });

  // 정책: 새 클립을 저장한 뒤에만 기존 파일을 삭제한다.
  if (savedClip) {
    await deleteDraftClipFilesSafely([
      savedClip.trimmedStoragePath,
      // 같은 저장 요청이 다시 오면 기존 경로가 곧 새 클립이므로 지우지 않는다.
      ...(savedClip.storagePath === path ? [] : [savedClip.storagePath]),
    ]);
  }

  return {
    clip: await toDraftClip(row),
    trimJob: {
      clipId: row.id,
      storagePath: path,
      startTime,
      duration: slot.duration,
      ratio: slot.ratio,
      trimmedStoragePath,
    },
  };
}

// 원본은 그대로 두고 구간만 바꾼다. 자르기에 실패한 클립을 다시 시도할 때도 쓴다.
export async function updateDraftClipStartTime(
  draftId: string,
  name: string,
  startTime: number,
  currentUserId: string | null,
): Promise<SavedClip> {
  const { slot, savedClip } = await findEditableClipSlot(
    draftId,
    name,
    currentUserId,
  );
  if (!savedClip) throw new DraftClipNotFoundError(`${draftId}/${name}`);

  const trimmedStoragePath = createTrimmedPath(draftId);
  const row = await prisma.draftClip.update({
    where: { id: savedClip.id },
    data: { startTime, trimmedStoragePath, trimStatus: "trimming" },
  });

  await deleteDraftClipFilesSafely([savedClip.trimmedStoragePath]);

  return {
    clip: await toDraftClip(row),
    trimJob: {
      clipId: row.id,
      storagePath: row.storagePath,
      startTime,
      duration: slot.duration,
      ratio: slot.ratio,
      trimmedStoragePath,
    },
  };
}

export async function deleteDraftClip(
  draftId: string,
  name: string,
  currentUserId: string | null,
): Promise<void> {
  const { savedClip } = await findEditableClipSlot(
    draftId,
    name,
    currentUserId,
  );
  if (!savedClip) throw new DraftClipNotFoundError(`${draftId}/${name}`);

  await prisma.draftClip.delete({ where: { id: savedClip.id } });
  await deleteDraftClipFilesSafely([
    savedClip.storagePath,
    savedClip.trimmedStoragePath,
  ]);
}

function createTrimmedPath(draftId: string): string {
  return `${draftId}/trimmed/${randomUUID()}.mp4`;
}

// 수정할 수 있는 본인 시안인지, 템플릿에 있는 클립 항목인지 확인하고 클립 항목과 저장된 클립을 돌려준다.
async function findEditableClipSlot(
  draftId: string,
  name: string,
  currentUserId: string | null,
) {
  const draft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    include: {
      template: { select: { elements: true } },
      clips: { where: { name } },
    },
  });

  if (!draft) throw new DraftNotFoundError(draftId);
  if (draft.status !== "editing") throw new DraftNotEditableError(draftId);

  const slot = extractClipElements(draft.template.elements).find(
    ({ id }) => id === name,
  );
  if (!slot) {
    throw new InvalidDraftClipError(`템플릿에 없는 클립 항목입니다: ${name}`);
  }

  return { slot, savedClip: draft.clips.at(0) };
}
