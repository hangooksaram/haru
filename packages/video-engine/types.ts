/** 기본정보에 공통으로 적용하는 최대 글자 수. 공백을 포함해 센다. */
export const BASIC_INFO_MAX_LENGTH = 20;

type InputFieldBase = {
  id: string;
  /** 유저 화면에 그대로 보이는 이름 */
  label: string;
  defaultValue: string;
};

/** 유저가 바꿀 수 있는 템플릿의 입력 항목 */
export type InputField = InputFieldBase &
  (
    | { kind: "caption"; maxLength: number }
    | { kind: "info" }
    | { kind: "date" }
    // group: 사진의 종류. ratio: 사진 비율, 가로 ÷ 세로
    | { kind: "photo"; group: string; ratio: number }
    // ratio: 클립 자리의 비율, 가로 ÷ 세로. duration: 자리의 길이(초)
    | { kind: "clip"; ratio: number; duration: number }
  );

export type InputFieldKind = InputField["kind"];

export type AspectRatio = "16:9" | "9:16" | "1:1";

/** 템플릿 파일에서 읽어 저장하는 값 */
export type TemplateDetails = {
  inputFields: InputField[];
  /** 영상 길이(초) */
  duration: number;
  /** 썸네일로 쓸 시점(초) */
  snapshotTime: number;
  aspectRatio: AspectRatio;
};

/** 규칙 위반 하나. target은 문제가 있는 항목의 id나 파일 이름이다. */
export type TemplateViolation = { target?: string; reason: string };

export type TemplateCheckName =
  | "folder"
  | "references"
  | "aspectRatio"
  | "inputFields"
  | "timing"
  | "official";

/** 검사 항목 하나의 결과. 앞 항목을 고쳐야 검사할 수 있으면 skipped다. */
export type TemplateCheck = {
  name: TemplateCheckName;
  status: "passed" | "failed" | "skipped";
  violations: TemplateViolation[];
};

/** 선언에 적힌 항목. 규칙을 어긴 항목도 고칠 수 있게 그대로 담는다. */
export type DeclaredField = {
  /** 선언 배열에서의 위치. id가 겹치거나 없을 수도 있어 위치로 구분한다. */
  index: number;
  id: string;
  /** id나 type이 규칙에 맞지 않으면 null */
  kind: InputFieldKind | null;
  /** 사진의 종류 */
  group: string | null;
  label: string;
  defaultValue: string;
  maxLength: number | null;
  /** 날짜 기본값이 고를 수 없는 형식일 때 제안하는 값 */
  suggestedDefault: string | null;
};

/** 등록하기 전에 고칠 수 있는 값 */
export type EditableTemplate = {
  fields: DeclaredField[];
  snapshotTime: number | null;
};

export type FieldEdit = Pick<
  DeclaredField,
  "index" | "label" | "defaultValue" | "maxLength"
>;

export type TemplateEdits = {
  fields: FieldEdit[];
  snapshotTime: number | null;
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
