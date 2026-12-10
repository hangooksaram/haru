import { computeAutoCrop } from "@/features/draft/lib/computeAutoCrop";

import type { PhotoCrop } from "@/features/draft/types";

// 정책: 두 슬롯의 사진을 맞바꾸면 옮겨간 슬롯의 ratio로 다시 자동 크롭한다. ratio가 같아도 다시 자동 크롭한다.
// 서버는 원본 크기를 저장하지 않으므로, 원래 슬롯의 crop과 ratio로 원본의 가로÷세로를 되짚는다.
// (crop.width × 원본 가로) ÷ (crop.height × 원본 세로) = fromRatio
export function computeSwapAutoCrop(
  crop: PhotoCrop,
  fromRatio: number,
  toRatio: number,
): PhotoCrop {
  const imageAspect = (fromRatio * crop.height) / crop.width;

  return computeAutoCrop(imageAspect, toRatio);
}
