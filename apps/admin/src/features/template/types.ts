export type TemplateSyncStatus = "not_imported" | "imported" | "changed";

// 가져오기 때 분류를 끝낸 요소. web은 이 분류를 그대로 읽기만 한다.
// name은 Creatomate modifications 키, label은 web 화면에 보여줄 이름이다.
export type TemplateElement =
  // name: Creatomate 요소 이름(그룹_칸), group: 화면에 보여줄 그룹 이름
  | {
      type: "image";
      id: string;
      name: string;
      source?: string;
      group: string;
    }
  // name: 텍스트 안 {{placeholder}}의 이름
  | { type: "기본정보"; name: string; label: string }
  // name: Creatomate 요소 이름(자막_번호*최대 글자 수), maxLength: * 뒤 숫자
  | {
      type: "자막";
      name: string;
      label: string;
      text: string;
      maxLength: number;
    }
  // 기본정보도 자막도 아닌 텍스트 요소. web에서는 쓰지 않고 어드민 확인용으로만 저장한다.
  | { type: "무시됨"; id: string; name: string; text: string };

export type TemplateSummary = {
  ko?: string;
  en?: string;
};

export type Template = {
  id: string;
  name: string;
  createdAt: string;
  status: TemplateSyncStatus;
  price: number | null;
  isActive: boolean;
  tags: string[] | null;
  updatedAt: string | null;
  elements: TemplateElement[] | null;
  duration: number | null;
  snapshotTime: number | null;
  summary: TemplateSummary | null;
};
