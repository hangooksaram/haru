import { describe, expect, it } from "vitest";

import { buildPreviewValues } from "./buildPreviewValues";

import type { DraftPhoto } from "@/features/draft/types";
import type {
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

function build(photos: DraftPhoto[], text: string) {
  return buildPreviewValues({
    textElements: [CAPTION],
    photoElements: [PHOTO],
    texts: [{ name: "caption_1", text }],
    photos,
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
  });
});
