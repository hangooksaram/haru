export type InputFieldKind = "caption" | "info" | "date" | "photo";

/** 유저가 바꿀 수 있는 템플릿의 입력 항목 */
export type InputField = {
  id: string;
  kind: InputFieldKind;
  label: string;
  defaultValue: string;
  /** 최대 글자 수 (caption) */
  maxLength?: number;
  /** 사진 비율, 가로 ÷ 세로 (photo) */
  ratio?: number;
};

/** 템플릿에 넣을 값. texts와 photoUrls의 키는 입력 항목 id다. */
export type TemplateInput = {
  /** 템플릿 파일이 있는 서버 폴더의 경로 */
  templateDir: string;
  texts: Record<string, string>;
  photoUrls: Record<string, string>;
};

export type ProductionRequest = TemplateInput & { videoId: string };

export type ProductionResult = { videoId: string } & (
  | { status: "producing" }
  // videoUrl은 곧 만료되는 임시 주소라 저장하지 않고 바로 내려받는다.
  | { status: "completed"; videoUrl: string }
  | { status: "failed"; reason: string }
);
