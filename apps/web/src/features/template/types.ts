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

export type TemplateTextElementType = "기본정보" | "자막";

export type TemplateTextElement = {
  type: TemplateTextElementType;
  name: string;
  text: string;
  // 자막만 있다. 템플릿 가져오기 때 저장한 최대 글자 수
  maxLength?: number;
};

export type TemplatePhotoFit = "cover" | "contain" | "fill";

// GET /templates/{templateId}/photo-elements 응답 항목
export type TemplatePhotoElement = {
  name: string;
  // 가로÷세로 (예: 9:16 → 0.5625)
  ratio: number;
  fit: TemplatePhotoFit;
};

export type TemplateLang = "ko" | "en";

// GET /templates/{templateId} 응답. summary는 요청 언어로 이미 골라서 내려준다.
export type TemplateDetail = Omit<Template, "summary"> & {
  summary: string | null;
};
