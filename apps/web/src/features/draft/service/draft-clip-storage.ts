import "server-only";

import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getR2Client } from "@/lib/r2Client";
import { getServerEnv } from "@/lib/serverEnv";

// 클립은 200MB까지 받으므로 사진과 달리 R2 비공개 버킷에 둔다.
// R2에는 Storage RLS가 없어, 이 파일의 함수는 소유자를 확인한 뒤에만 부른다.
const SIGNED_URL_EXPIRES_IN_SECONDS = 60 * 60;

type ClipFileMeta = {
  contentType: string;
  size: number;
};

// 브라우저가 R2에 바로 올릴 수 있는 URL. 발급할 때 확인한 형식·용량과 다른 파일은 R2가 거부한다.
export async function createDraftClipUploadUrl(
  path: string,
  { contentType, size }: ClipFileMeta,
): Promise<string> {
  return getSignedUrl(
    getR2Client(),
    new PutObjectCommand({
      Bucket: getServerEnv("R2_CLIP_BUCKET"),
      Key: path,
      ContentType: contentType,
      ContentLength: size,
    }),
    {
      expiresIn: SIGNED_URL_EXPIRES_IN_SECONDS,
      signableHeaders: new Set(["host", "content-type", "content-length"]),
    },
  );
}

export async function getDraftClipSignedUrl(path: string): Promise<string> {
  return getSignedUrl(
    getR2Client(),
    new GetObjectCommand({ Bucket: getServerEnv("R2_CLIP_BUCKET"), Key: path }),
    { expiresIn: SIGNED_URL_EXPIRES_IN_SECONDS },
  );
}

// 파일이 없으면 null
export async function getDraftClipFileMeta(
  path: string,
): Promise<ClipFileMeta | null> {
  try {
    const { ContentType, ContentLength } = await getR2Client().send(
      new HeadObjectCommand({
        Bucket: getServerEnv("R2_CLIP_BUCKET"),
        Key: path,
      }),
    );

    return { contentType: ContentType ?? "", size: ContentLength ?? 0 };
  } catch (error) {
    if (error instanceof NotFound) return null;

    throw error;
  }
}

export async function downloadDraftClip(
  path: string,
  filePath: string,
): Promise<void> {
  const { Body } = await getR2Client().send(
    new GetObjectCommand({ Bucket: getServerEnv("R2_CLIP_BUCKET"), Key: path }),
  );
  if (!(Body instanceof Readable)) {
    throw new Error(`클립 파일을 읽을 수 없습니다: ${path}`);
  }

  await pipeline(Body, createWriteStream(filePath));
}

export async function uploadTrimmedClip(
  path: string,
  filePath: string,
): Promise<void> {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getServerEnv("R2_CLIP_BUCKET"),
      Key: path,
      Body: await readFile(filePath),
      ContentType: "video/mp4",
    }),
  );
}

// 없는 파일이 섞여 있어도 성공한다.
export async function deleteDraftClipFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  const { Errors } = await getR2Client().send(
    new DeleteObjectsCommand({
      Bucket: getServerEnv("R2_CLIP_BUCKET"),
      Delete: { Objects: paths.map((Key) => ({ Key })), Quiet: true },
    }),
  );

  if (Errors?.length) {
    throw new Error(
      `클립 파일 삭제 실패: ${Errors.map(({ Key, Code }) => `${Key}(${Code})`).join(", ")}`,
    );
  }
}

// 새 클립은 이미 저장됐으므로, 쓰지 않는 파일을 못 지워도 요청을 실패시키지 않는다.
export async function deleteDraftClipFilesSafely(
  paths: string[],
): Promise<void> {
  try {
    await deleteDraftClipFiles(paths);
  } catch (error) {
    console.error("[draft-clip] unused file delete failed", paths, error);
  }
}
