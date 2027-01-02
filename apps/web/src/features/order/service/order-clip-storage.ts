import "server-only";

import { CopyObjectCommand } from "@aws-sdk/client-s3";

import { getR2Client } from "@/lib/r2Client";
import { getServerEnv } from "@/lib/serverEnv";

// 시안의 자른 파일을 주문용 경로로 복사한다. R2 안에서 복사하므로 서버가 파일을 내려받지 않는다.
export async function copyDraftClipToOrderClip(
  fromPath: string,
  toPath: string,
): Promise<void> {
  const bucket = getServerEnv("R2_CLIP_BUCKET");

  await getR2Client().send(
    new CopyObjectCommand({
      Bucket: bucket,
      CopySource: encodeURI(`${bucket}/${fromPath}`),
      Key: toPath,
    }),
  );
}
