import type { AspectRatio } from "@haru/video-engine/types";

// 세로·정사각 영상은 폭을 다 쓰면 화면 높이를 넘으므로, 높이 70dvh에 맞춰 폭을 줄인다.
const PREVIEW_SIZE_CLASSES: Record<AspectRatio, string> = {
  "16:9": "aspect-video w-full",
  "9:16": "mx-auto aspect-9/16 w-full max-w-[calc(70dvh*9/16)]",
  "1:1": "mx-auto aspect-square w-full max-w-[70dvh]",
};

export function getPreviewSizeClass(aspectRatio: AspectRatio): string {
  return PREVIEW_SIZE_CLASSES[aspectRatio];
}
