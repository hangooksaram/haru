import { describe, expect, it } from "vitest";

import { buildPreviewValues } from "./buildPreviewValues";

import type { DraftClip, DraftPhoto } from "@/features/draft/types";
import type {
  TemplateClipElement,
  TemplatePhotoElement,
  TemplateTextElement,
} from "@/features/template/types";

const CAPTION: TemplateTextElement = {
  id: "caption_1",
  kind: "caption",
  label: "첫 장면",
  defaultValue: "기본 문구",
  maxLength: 10,
};
const PHOTO: TemplatePhotoElement = {
  id: "couple_1",
  kind: "photo",
  group: "couple",
  label: "커플 사진",
  defaultValue: "assets/couple.jpg",
  ratio: 1,
};
const UPLOADED: DraftPhoto = {
  id: "photo-1",
  name: "couple_1",
  position: 0,
  url: "https://storage.example/original.jpg?token=a",
  crop: { x: 0.1, y: 0, width: 0.5, height: 1 },
  croppedUrl: "https://app.example/api/photos/cropped?sig=abc",
};

const CLIP: TemplateClipElement = {
  id: "clip_1",
  kind: "clip",
  label: "아기 영상",
  defaultValue: "assets/clip.mp4",
  ratio: 1,
  duration: 3,
};

function build(photos: DraftPhoto[], text: string, clips: DraftClip[] = []) {
  return buildPreviewValues({
    textElements: [CAPTION],
    photoElements: [PHOTO],
    clipElements: [CLIP],
    texts: [{ name: "caption_1", text }],
    photos,
    clips,
  });
}

describe("buildPreviewValues", () => {
  it("미리보기의 사진 항목에는 원본이 아니라 크롭한 사진을 넣는다", () => {
    expect(build([UPLOADED], "").couple_1.value).toBe(UPLOADED.croppedUrl);
  });

  it("비어 있는 항목에는 템플릿의 기본값을 넣는다", () => {
    const values = build([], "  ");

    expect(values.caption_1.value).toBe("기본 문구");
    expect(values.couple_1.value).toBe("assets/couple.jpg");
    expect(values.clip_1.value).toBe("assets/clip.mp4");
  });

  it("클립은 자르기가 끝나지 않아도 고른 구간부터 미리보기에 반영한다", () => {
    const url = "https://r2.example/draft-1/original/a.mp4";
    const values = build([], "", [
      { name: "clip_1", url, startTime: 4, trimStatus: "trimming" },
    ]);

    expect(values.clip_1.value).toEqual({ url, startTime: 4 });
  });
});
