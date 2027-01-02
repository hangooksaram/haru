import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { DeclaredFieldRow } from "@/features/template/lib/groupDeclaredFields";
import type { InputFieldKind } from "@haru/video-engine/types";

export type FieldDraft = {
  label: string;
  defaultValue: string;
  maxLength: string;
};

type Props = {
  row: DeclaredFieldRow;
  draft: FieldDraft;
  disabled: boolean;
  onChange: (changes: Partial<FieldDraft>) => void;
};

const KIND_LABEL: Record<InputFieldKind, string> = {
  caption: "자막",
  info: "기본정보",
  date: "날짜",
  photo: "사진",
  clip: "클립",
};

export function DeclaredFieldEditor({ row, draft, disabled, onChange }: Props) {
  const { title, fields, reasons } = row;
  const { kind, maxLength, suggestedDefault } = fields[0]!;
  const labels = [...new Set(fields.map(({ label }) => label))];
  const hasUnusedMaxLength =
    (kind === "info" || kind === "date") && maxLength !== null;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex items-center gap-2 text-xs">
        <code className="font-medium">{title}</code>
        <Badge variant="outline">
          {kind ? KIND_LABEL[kind] : "종류 알 수 없음"}
        </Badge>
        {kind === "photo" ? (
          <span className="text-muted-foreground">{fields.length}장</span>
        ) : null}
      </div>
      {reasons.length > 0 ? (
        <ul className="text-destructive space-y-1 text-xs break-words">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="w-56 space-y-1 text-xs">
          <span>{kind === "photo" ? "그룹 이름" : "이름"} (label)</span>
          <Input
            value={draft.label}
            placeholder={labels.length > 1 ? "함께 쓸 이름" : undefined}
            disabled={disabled}
            onChange={(event) => onChange({ label: event.target.value })}
          />
        </label>
        {kind === "photo" || kind === "clip" ? null : (
          <label className="w-80 space-y-1 text-xs">
            <span>기본 문구 (default)</span>
            <Input
              value={draft.defaultValue}
              disabled={disabled}
              onChange={(event) =>
                onChange({ defaultValue: event.target.value })
              }
            />
          </label>
        )}
        {kind === "caption" ? (
          <label className="w-28 space-y-1 text-xs">
            <span>최대 글자 수</span>
            <Input
              type="number"
              min={1}
              value={draft.maxLength}
              disabled={disabled}
              onChange={(event) => onChange({ maxLength: event.target.value })}
            />
          </label>
        ) : null}
        {suggestedDefault && draft.defaultValue !== suggestedDefault ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => onChange({ defaultValue: suggestedDefault })}
          >
            {suggestedDefault}로 바꾸기
          </Button>
        ) : null}
      </div>
      {hasUnusedMaxLength ? (
        <p className="text-muted-foreground text-xs">
          저장하면 maxLength({maxLength})를 지웁니다.
        </p>
      ) : null}
    </div>
  );
}
