import type { AspectRatio, InputField } from "@haru/video-engine/types";

export type TemplateSummary = {
  ko?: string;
  en?: string;
};

export type Template = {
  id: string;
  name: string;
  price: number | null;
  tags: string[];
  duration: number;
  photoCount: number;
  summary: TemplateSummary | null;
  thumbnailUrl: string | null;
};

// GET /templates/{templateId}/text-elements 응답 항목. info·date는 기본정보, caption은 자막이다.
export type TemplateTextElement = Exclude<
  InputField,
  { kind: "photo" | "clip" }
>;

// GET /templates/{templateId}/photo-elements 응답 항목
export type TemplatePhotoElement = Extract<InputField, { kind: "photo" }>;

export type TemplateClipElement = Extract<InputField, { kind: "clip" }>;

export type TemplateLang = "ko" | "en";

// GET /templates 응답 항목. summary는 요청 언어로 이미 골라서 내려준다.
export type TemplateListItem = Omit<Template, "summary"> & {
  summary: string | null;
};

// GET /templates/{templateId} 응답
export type TemplateDetail = TemplateListItem & {
  aspectRatio: AspectRatio;
  // 미리보기로 열 템플릿 HTML의 주소
  previewUrl: string;
};
