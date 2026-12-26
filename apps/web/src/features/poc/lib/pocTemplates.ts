/** PoC 화면에서 고를 수 있는 템플릿. id는 public/templates 아래 폴더 이름이다. */
export const POC_TEMPLATES = [
  { id: "poc", label: "기본 12초" },
  { id: "poc-stage5-12s", label: "영상 겹침 12초" },
  { id: "poc-stage5-2m", label: "영상 겹침 2분" },
  { id: "poc-effects", label: "효과 모음 42초" },
  { id: "poc-linen", label: "리넨 콜라주 15초" },
] as const;

export type PocTemplateId = (typeof POC_TEMPLATES)[number]["id"];

export function isPocTemplateId(value: unknown): value is PocTemplateId {
  return POC_TEMPLATES.some(({ id }) => id === value);
}
