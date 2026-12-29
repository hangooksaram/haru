import "server-only";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// 템플릿 썸네일은 누구나 보는 상품 미리보기라 Cloudflare R2의 공개 버킷(R2_THUMBNAIL_BUCKET)에 둔다.
let client: S3Client | null = null;

function getClient(): S3Client {
  client ??= new S3Client({
    // SDK가 요구하지만 R2는 사용하지 않는 값
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });

  return client;
}

export async function uploadThumbnailFile(
  path: string,
  body: Uint8Array,
): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: process.env.R2_THUMBNAIL_BUCKET,
      Key: path,
      Body: body,
      ContentType: "image/jpeg",
    }),
  );
}
