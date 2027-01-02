import type { InputField, InputFieldKind } from "@haru/video-engine/types";

const INPUT_FIELD_KINDS: readonly InputFieldKind[] = [
  "caption",
  "info",
  "date",
  "photo",
  "clip",
];

// templates.elements의 값이 입력 항목인지 확인한다.
// 등록할 때 규칙을 모두 검사하므로 여기서는 예전 형식(Creatomate 요소)만 걸러낸다.
export function isInputField(value: unknown): value is InputField {
  if (typeof value !== "object" || value === null) return false;

  return INPUT_FIELD_KINDS.includes((value as InputField).kind);
}
