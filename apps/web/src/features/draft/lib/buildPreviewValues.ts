import { trimBlankText } from "@/features/draft/lib/trimBlankText";

import type { DraftPhoto, DraftSavedText } from "@/features/draft/types";
import type {
  TemplatePhotoElement,
  TemplateTextElement,
} from "@/features/template/types";

type Params = {
  textElements: TemplateTextElement[];
  photoElements: TemplatePhotoElement[];
  texts: DraftSavedText[];
  photos: DraftPhoto[];
};

export type PreviewValue = {
  // 미리보기에 넣을 글자 또는 사진 주소
  value: string;
  // 내용이 바뀌었는지 비교할 값. 사진 주소는 조회할 때마다 서명이 새로 붙으므로 파일 경로와 크롭으로 비교한다.
  version: string;
};

function toPhotoValue(photo: DraftPhoto): PreviewValue {
  return {
    // 정책: 미리보기에는 크롭한 사진을 노출한다.
    value: photo.croppedUrl,
    version: `${photo.url.split("?")[0]} ${JSON.stringify(photo.crop)}`,
  };
}

// 미리보기에 넣을 값을 입력 항목 id별로 만든다. 비어 있는 항목은 템플릿의 기본값을 쓴다.
export function buildPreviewValues({
  textElements,
  photoElements,
  texts,
  photos,
}: Params): Record<string, PreviewValue> {
  const textByName = new Map(texts.map(({ name, text }) => [name, text]));
  const photoByName = new Map(photos.map((photo) => [photo.name, photo]));

  return Object.fromEntries([
    ...textElements.map(({ id, defaultValue }) => {
      const text = textByName.get(id) ?? "";
      const value = trimBlankText(text) === "" ? defaultValue : text;

      return [id, { value, version: value }];
    }),
    ...photoElements.map(({ id, defaultValue }) => {
      const photo = photoByName.get(id);

      return [
        id,
        photo
          ? toPhotoValue(photo)
          : { value: defaultValue, version: defaultValue },
      ];
    }),
  ]);
}
