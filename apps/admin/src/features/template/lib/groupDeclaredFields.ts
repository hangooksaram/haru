import type {
  DeclaredField,
  TemplateViolation,
} from "@haru/video-engine/types";

/** 화면에서 한 줄로 고치는 단위. 같은 종류의 사진은 label을 함께 쓰므로 한 줄로 묶는다. */
export type DeclaredFieldRow = {
  key: string;
  title: string;
  fields: DeclaredField[];
  reasons: string[];
};

export function groupDeclaredFields(
  fields: DeclaredField[],
  violations: TemplateViolation[],
): DeclaredFieldRow[] {
  const rows = new Map<string, DeclaredFieldRow>();

  for (const field of fields) {
    const key = field.group ?? String(field.index);
    const row = rows.get(key);
    if (row) row.fields.push(field);
    else {
      const title = field.group ?? (field.id || `${field.index + 1}번째 항목`);
      rows.set(key, { key, title, fields: [field], reasons: [] });
    }
  }

  for (const row of rows.values()) {
    const targets = new Set([row.title, ...row.fields.map(({ id }) => id)]);
    row.reasons = violations
      .filter(({ target }) => target !== undefined && targets.has(target))
      .map(({ target, reason }) =>
        target === row.title ? reason : `${target}: ${reason}`,
      );
  }
  return [...rows.values()];
}
