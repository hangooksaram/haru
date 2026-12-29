import "server-only";

import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getServerEnv } from "@/lib/serverEnv";

// 완성 영상·썸네일은 Cloudflare R2의 비공개 버킷에 두고, 조회할 때마다 만료 시간이 있는 서명 URL을 발급한다.
// Creatomate는 결과 파일을 30일 뒤 삭제하므로 완료 즉시 이 저장소로 옮긴다.
const SIGNED_URL_EXPIRES_IN_SECONDS = 60 * 60;

let client: S3Client | null = null;

function getClient(): S3Client {
  client ??= new S3Client({
    // SDK가 요구하지만 R2는 사용하지 않는 값
    region: "auto",
    endpoint: `https://${getServerEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: getServerEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getServerEnv("R2_SECRET_ACCESS_KEY"),
    },
  });

  return client;
}

type UploadVideoFileParams = {
  path: string;
  body: Uint8Array;
  contentType: string;
  // 지정하면 서명 URL로 열 때 브라우저가 이 값대로 처리한다(예: 다운로드). <video> 재생에는 영향이 없다.
  contentDisposition?: string;
};

export async function uploadVideoFile({
  path,
  body,
  contentType,
  contentDisposition,
}: UploadVideoFileParams): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: getServerEnv("R2_VIDEO_BUCKET"),
      Key: path,
      Body: body,
      ContentType: contentType,
      ContentDisposition: contentDisposition,
    }),
  );
}

export async function getVideoFileSignedUrl(path: string): Promise<string> {
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({
      Bucket: getServerEnv("R2_VIDEO_BUCKET"),
      Key: path,
    }),
    { expiresIn: SIGNED_URL_EXPIRES_IN_SECONDS },
  );
}
