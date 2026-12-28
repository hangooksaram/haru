export type TemplateVariable = {
  id: string;
  type: string;
  label: string;
  description?: string;
  default: unknown;
  /** 최대 글자 수 (string) */
  maxLength?: number;
  /** 사진이 잘리는 비율, 가로 ÷ 세로 (image) */
  ratio?: number;
};

export type TemplateValues = Record<string, string>;

export type RenderStatus = "rendering" | "completed" | "failed";
