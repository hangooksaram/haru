export type TemplateSyncStatus = "not_imported" | "imported" | "changed";

export type PhotoFit = "cover" | "contain" | "fill";

export type TemplateElement =
  // ratio: 가로÷세로 (예: 9:16 → 0.5625)
  | {
      id: string;
      name: string;
      type: "image";
      source?: string;
      ratio: number;
      fit: PhotoFit;
    }
  // maxLength: 자막 요소만 있다. name의 * 뒤 숫자(최대 글자 수)
  | {
      id: string;
      name: string;
      type: "text";
      text: string;
      maxLength?: number;
    };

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
