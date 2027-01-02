import { trimBlankText } from "@/features/draft/lib/trimBlankText";

import type {
  DraftClip,
  DraftPhoto,
  DraftSavedText,
} from "@/features/draft/types";
import type {
  TemplateClipElement,
  TemplatePhotoElement,
  TemplateTextElement,
} from "@/features/template/types";
import type { PreviewClip } from "@haru/video-engine/browser";

type Params = {
  textElements: TemplateTextElement[];
  photoElements: TemplatePhotoElement[];
  clipElements: TemplateClipElement[];
  texts: DraftSavedText[];
  photos: DraftPhoto[];
  clips: DraftClip[];
};

export type PreviewValue = {
  // 미리보기에 넣을 글자, 사진 주소, 클립
  value: string | PreviewClip;
  // 내용이 바뀌었는지 비교할 값. 파일 주소는 조회할 때마다 서명이 새로 붙으므로 경로와 크롭·구간으로 비교한다.
  version: string;
};

function toPhotoValue(photo: DraftPhoto): PreviewValue {
  return {
    // 정책: 미리보기에는 크롭한 사진을 노출한다.
    value: photo.croppedUrl,
    version: `${photo.url.split("?")[0]} ${JSON.stringify(photo.crop)}`,
  };
}

// 자르기를 기다리지 않도록 원본을 고른 구간부터 재생한다.
function toClipValue({ url, startTime }: DraftClip): PreviewValue {
  return {
    value: { url, startTime },
    version: `${url.split("?")[0]} ${startTime}`,
  };
}

// 미리보기에 넣을 값을 입력 항목 id별로 만든다. 비어 있는 항목은 템플릿의 기본값을 쓴다.
export function buildPreviewValues({
  textElements,
  photoElements,
  clipElements,
  texts,
  photos,
  clips,
}: Params): Record<string, PreviewValue> {
  const textByName = new Map(texts.map(({ name, text }) => [name, text]));
  const photoByName = new Map(photos.map((photo) => [photo.name, photo]));
  const clipByName = new Map(clips.map((clip) => [clip.name, clip]));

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
    ...clipElements.map(({ id, defaultValue }) => {
      const clip = clipByName.get(id);

      return [
        id,
        clip
          ? toClipValue(clip)
          : { value: defaultValue, version: defaultValue },
      ];
    }),
  ]);
}
