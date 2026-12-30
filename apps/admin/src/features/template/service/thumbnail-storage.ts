import "server-only";

import { PutObjectCommand } from "@aws-sdk/client-s3";

import { getR2Client } from "@/lib/r2";

// 템플릿 썸네일은 누구나 보는 상품 미리보기라 Cloudflare R2의 공개 버킷(R2_THUMBNAIL_BUCKET)에 둔다.
export async function uploadThumbnailFile(
  path: string,
  body: Uint8Array,
): Promise<void> {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: process.env.R2_THUMBNAIL_BUCKET,
      Key: path,
      Body: body,
      ContentType: "image/jpeg",
    }),
  );
}
