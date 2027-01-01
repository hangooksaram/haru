import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

import { getServerEnv } from "@/lib/serverEnv";

let client: S3Client | null = null;

export function getR2Client(): S3Client {
  client ??= new S3Client({
    // SDK가 요구하지만 R2는 사용하지 않는 값
    region: "auto",
    endpoint: `https://${getServerEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: getServerEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getServerEnv("R2_SECRET_ACCESS_KEY"),
    },
    // 기본값이면 업로드 URL에 빈 파일의 체크섬이 들어가 브라우저가 올리는 파일과 맞지 않는다.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });

  return client;
}
