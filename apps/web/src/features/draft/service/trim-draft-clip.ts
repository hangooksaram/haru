import "server-only";

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { prisma } from "@haru/db";

import {
  deleteDraftClipFilesSafely,
  downloadDraftClip,
  uploadTrimmedClip,
} from "./draft-clip-storage";
import { trimClipFile } from "./trim-clip-file";

export type ClipTrimJob = {
  clipId: string;
  storagePath: string;
  startTime: number;
  duration: number;
  ratio: number;
  trimmedStoragePath: string;
};

// 원본에서 고른 구간만 잘라 제작용 파일을 만든다. 응답을 보낸 뒤 실행하므로 에러를 던지지 않고 상태로 남긴다.
export async function trimDraftClip(job: ClipTrimJob): Promise<void> {
  const isTrimmed = await createTrimmedFile(job);

  // 자르는 동안 구간을 다시 고르거나 클립을 교체·삭제하면 경로가 달라져 이 작업의 결과는 저장하지 않는다.
  const { count } = await prisma.draftClip.updateMany({
    where: { id: job.clipId, trimmedStoragePath: job.trimmedStoragePath },
    data: { trimStatus: isTrimmed ? "ready" : "failed" },
  });

  if (count === 0) await deleteDraftClipFilesSafely([job.trimmedStoragePath]);
}

async function createTrimmedFile(job: ClipTrimJob): Promise<boolean> {
  const folder = await mkdtemp(path.join(tmpdir(), "haru-clip-"));
  const inputPath = path.join(folder, "input");
  const outputPath = path.join(folder, "output.mp4");

  try {
    await downloadDraftClip(job.storagePath, inputPath);
    await trimClipFile({
      inputPath,
      outputPath,
      startTime: job.startTime,
      duration: job.duration,
      ratio: job.ratio,
    });
    await uploadTrimmedClip(job.trimmedStoragePath, outputPath);

    return true;
  } catch (error) {
    console.error("[trimDraftClip] failed", job.clipId, error);

    return false;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
