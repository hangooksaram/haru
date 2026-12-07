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

// 어드민이 템플릿을 가져올 때 저장한 텍스트 요소
export type TemplateTextElement = {
  type: TemplateTextElementType;
  // Creatomate modifications 키. 시안 texts의 name도 이 값이다.
  name: string;
  // 화면에 보여줄 이름
  label: string;
  // 자막만 있다. 기본 문구
  text?: string;
  // 자막만 있다. 최대 글자 수
  maxLength?: number;
};

// 어드민이 템플릿을 가져올 때 저장한 사진 요소. 같은 group끼리 붙어 있고, 화면 순서대로 정렬되어 있다.
export type TemplatePhotoElement = {
  // Creatomate modifications 키. 시안 photos의 name도 이 값이다.
  name: string;
  // 화면에 보여줄 그룹 이름
  group: string;
};

export type TemplateLang = "ko" | "en";

// GET /templates/{templateId} 응답. summary는 요청 언어로 이미 골라서 내려준다.
export type TemplateDetail = Omit<Template, "summary"> & {
  summary: string | null;
};
