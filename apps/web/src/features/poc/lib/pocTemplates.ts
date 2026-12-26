/** PoC 화면에서 고를 수 있는 템플릿. id는 public/templates 아래 폴더 이름이다. */
export const POC_TEMPLATES = [
  { id: "poc-effects", label: "효과 모음 42초" },
  { id: "our-exhibition", label: "우리의 전시 190초" },
] as const;

export type PocTemplateId = (typeof POC_TEMPLATES)[number]["id"];

export function isPocTemplateId(value: unknown): value is PocTemplateId {
  return POC_TEMPLATES.some(({ id }) => id === value);
}
