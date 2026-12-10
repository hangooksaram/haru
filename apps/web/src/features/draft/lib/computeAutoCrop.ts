import type { PhotoCrop } from "@/features/draft/types";

// 정책: 사진을 템플릿 사진 요소의 ratio(가로÷세로)로 자동 크롭한다. 기준 위치는 가운데다.
// 비율 안에서 가장 큰 영역을 고른다. imageAspect는 원본 사진의 가로÷세로다.
export function computeAutoCrop(imageAspect: number, ratio: number): PhotoCrop {
  if (imageAspect > ratio) {
    const width = ratio / imageAspect;

    return { x: (1 - width) / 2, y: 0, width, height: 1 };
  }

  const height = imageAspect / ratio;

  return { x: 0, y: (1 - height) / 2, width: 1, height };
}
