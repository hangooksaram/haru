import type { EditableTemplate, TemplateCheck } from "@haru/video-engine/types";

export type TemplateSummary = {
  ko?: string;
  en?: string;
};

export type Template = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  price: number | null;
  isActive: boolean;
  tags: string[];
  // 화면에는 저장된 값을 그대로 펼쳐 보여주기만 한다.
  elements: unknown;
  duration: number;
  snapshotTime: number | null;
  aspectRatio: string | null;
  // Creatomate에서 가져온 예전 템플릿은 비어 있다.
  storagePath: string | null;
  summary: TemplateSummary | null;
};

// checkId로 임시 폴더의 파일을 고치거나 등록한다. 등록은 isPassed일 때만 된다.
export type CheckResult =
  | {
      success: true;
      checkId: string;
      isPassed: boolean;
      checks: TemplateCheck[];
      // index.html이 없으면 null
      editable: EditableTemplate | null;
    }
  | { success: false; message: string };

export type RegisterResult =
  | { success: true; id: string; result: "registered" | "updated" }
  | { success: false; step: "validate" | "upload" | "save"; message: string };
