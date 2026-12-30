import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeclaredFieldEditor } from "@/features/template/components/DeclaredFieldEditor";
import { TemplateCheckList } from "@/features/template/components/TemplateCheckList";
import { groupDeclaredFields } from "@/features/template/lib/groupDeclaredFields";

import type { FieldDraft } from "@/features/template/components/DeclaredFieldEditor";
import type { DeclaredFieldRow } from "@/features/template/lib/groupDeclaredFields";
import type {
  EditableTemplate,
  TemplateCheck,
  TemplateCheckName,
  TemplateEdits,
} from "@haru/video-engine/types";

type Props = {
  checks: TemplateCheck[];
  editable: EditableTemplate;
  disabled: boolean;
  /** 저장하지 않은 수정이 생기면 부른다. */
  onDirty: () => void;
  onSave: (edits: TemplateEdits) => void;
};

function toDraft({ fields }: DeclaredFieldRow): FieldDraft {
  const { label, defaultValue, maxLength } = fields[0]!;
  const isSameLabel = fields.every((field) => field.label === label);
  return {
    // 사진마다 다르면 비워 두고 함께 쓸 이름을 입력받는다.
    label: isSameLabel ? label : "",
    defaultValue,
    maxLength: maxLength?.toString() ?? "",
  };
}

function toNumberOrNull(text: string) {
  return text.trim() === "" ? null : Number(text);
}

/** 검사 결과와, 위반한 항목을 바로 고치는 입력칸을 보여준다. */
export function TemplateCheckEditor({
  checks,
  editable,
  disabled,
  onDirty,
  onSave,
}: Props) {
  const violations =
    checks.find(({ name }) => name === "inputFields")?.violations ?? [];
  const rows = groupDeclaredFields(editable.fields, violations);
  const [drafts, setDrafts] = useState<Record<string, FieldDraft>>(() =>
    Object.fromEntries(rows.map((row) => [row.key, toDraft(row)])),
  );
  const [snapshotTime, setSnapshotTime] = useState(
    editable.snapshotTime?.toString() ?? "",
  );
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const visibleRows = rows.filter(
    ({ reasons }) => isShowingAll || reasons.length > 0,
  );
  const shownReasons = new Set(
    rows.flatMap(({ title, fields, reasons }) =>
      reasons.length > 0 ? [title, ...fields.map(({ id }) => id)] : [],
    ),
  );
  // maxLength 제거처럼 입력하지 않아도 저장만 하면 고쳐지는 위반이 있다.
  const canSave = isDirty || visibleRows.some(({ reasons }) => reasons.length);

  function markDirty() {
    setIsDirty(true);
    onDirty();
  }

  function changeDraft(key: string, changes: Partial<FieldDraft>) {
    setDrafts((prev) => ({ ...prev, [key]: { ...prev[key]!, ...changes } }));
    markDirty();
  }

  function handleSave() {
    onSave({
      fields: rows.flatMap(({ key, fields }) => {
        const draft = drafts[key]!;
        return fields.map((field) => ({
          index: field.index,
          // 비워 두면 원래 이름을 유지한다.
          label: draft.label.trim() || field.label,
          defaultValue:
            field.kind === "photo" ? field.defaultValue : draft.defaultValue,
          maxLength: toNumberOrNull(draft.maxLength),
        }));
      }),
      snapshotTime: toNumberOrNull(snapshotTime),
    });
  }

  function renderEditor(name: TemplateCheckName) {
    if (name === "inputFields" && rows.length > 0) {
      return (
        <div className="mt-2 ml-6 space-y-2">
          {visibleRows.map((row) => (
            <DeclaredFieldEditor
              key={row.key}
              row={row}
              draft={drafts[row.key]!}
              disabled={disabled}
              onChange={(changes) => changeDraft(row.key, changes)}
            />
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setIsShowingAll((prev) => !prev)}
          >
            {isShowingAll
              ? "고칠 항목만 보기"
              : `전체 항목 보기 (${rows.length})`}
          </Button>
        </div>
      );
    }
    if (name === "timing") {
      return (
        <label className="mt-2 ml-6 flex items-center gap-2 text-xs">
          썸네일 시점(초)
          <Input
            type="number"
            min={0}
            step="any"
            className="w-28"
            value={snapshotTime}
            disabled={disabled}
            onChange={(event) => {
              setSnapshotTime(event.target.value);
              markDirty();
            }}
          />
        </label>
      );
    }
    return null;
  }

  return (
    <div className="space-y-4">
      <TemplateCheckList
        checks={checks}
        isShownInEditor={({ target }) =>
          target !== undefined && shownReasons.has(target)
        }
        renderEditor={renderEditor}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || !canSave}
        onClick={handleSave}
      >
        저장하고 다시 검사
      </Button>
    </div>
  );
}
