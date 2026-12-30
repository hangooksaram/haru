import "server-only";

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { PutObjectCommand } from "@aws-sdk/client-s3";
import { listTemplateFiles } from "@haru/video-engine/server";

import { getContentType } from "@/features/template/lib/getContentType";
import { getR2Client } from "@/lib/r2";

const UPLOAD_BATCH_SIZE = 8;

async function uploadFile(key: string, sourcePath: string) {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: process.env.R2_TEMPLATE_BUCKET,
      Key: key,
      Body: await readFile(sourcePath),
      ContentType: key.endsWith(".zip")
        ? "application/zip"
        : getContentType(key),
      // 업데이트하면 새 폴더에 저장하므로 같은 주소의 내용은 바뀌지 않는다.
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

// 제작용 zip과 미리보기용 파일을 R2 공개 버킷의 새 폴더에 올리고, 그 폴더의 경로를 돌려준다.
export async function uploadTemplateFiles(
  templateId: string,
  { filesDir, zipPath }: { filesDir: string; zipPath: string },
): Promise<string> {
  if (!process.env.R2_TEMPLATE_BUCKET) {
    throw new Error("R2_TEMPLATE_BUCKET 환경변수가 설정되지 않았습니다.");
  }

  const storagePath = `templates/${templateId}/${randomUUID()}`;
  const files = await listTemplateFiles(filesDir);

  await uploadFile(`${storagePath}/template.zip`, zipPath);
  for (let start = 0; start < files.length; start += UPLOAD_BATCH_SIZE) {
    await Promise.all(
      files
        .slice(start, start + UPLOAD_BATCH_SIZE)
        .map((path) =>
          uploadFile(`${storagePath}/files/${path}`, join(filesDir, path)),
        ),
    );
  }

  return storagePath;
}
