import sharp from "sharp";

import type { PhotoCrop } from "@/features/draft/types";

// 비율(0~1) 크롭 영역을 픽셀로 바꿔 원본을 자른다. 반올림으로 원본 밖을 넘지 않게 맞춘다.
// 브라우저는 EXIF 회전을 적용한 모습으로 크롭 영역을 정하므로, 서버도 회전을 적용한 뒤 자른다.
export async function cropPhoto(
  source: ArrayBuffer,
  crop: PhotoCrop,
): Promise<{ data: Buffer; contentType: string }> {
  const image = sharp(Buffer.from(source), { autoOrient: true });
  const metadata = await image.metadata();
  const { width: imageWidth, height: imageHeight } = metadata.autoOrient;

  const left = Math.min(Math.round(crop.x * imageWidth), imageWidth - 1);
  const top = Math.min(Math.round(crop.y * imageHeight), imageHeight - 1);
  const width = Math.max(
    1,
    Math.min(Math.round(crop.width * imageWidth), imageWidth - left),
  );
  const height = Math.max(
    1,
    Math.min(Math.round(crop.height * imageHeight), imageHeight - top),
  );

  const { data, info } = await image
    .extract({ left, top, width, height })
    .toBuffer({ resolveWithObject: true });

  return { data, contentType: `image/${info.format}` };
}
