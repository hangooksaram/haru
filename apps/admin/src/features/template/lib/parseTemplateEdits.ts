import type { FieldEdit, TemplateEdits } from "@haru/video-engine/types";

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && value >= 0);
}

function isFieldEdit(value: unknown): value is FieldEdit {
  if (typeof value !== "object" || value === null) return false;
  return (
    "index" in value &&
    Number.isInteger(value.index) &&
    "label" in value &&
    typeof value.label === "string" &&
    "defaultValue" in value &&
    typeof value.defaultValue === "string" &&
    "maxLength" in value &&
    isNumberOrNull(value.maxLength)
  );
}

// 형식이 맞지 않으면 null이다. 값이 규칙에 맞는지는 고친 뒤 다시 검사해 확인한다.
export function parseTemplateEdits(body: unknown): TemplateEdits | null {
  if (typeof body !== "object" || body === null) return null;
  if (!("fields" in body) || !("snapshotTime" in body)) return null;

  const { fields, snapshotTime } = body;
  if (!Array.isArray(fields) || !fields.every(isFieldEdit)) return null;
  if (!isNumberOrNull(snapshotTime)) return null;
  return { fields, snapshotTime };
}
