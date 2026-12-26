import { Input } from "@/components/ui/input";

import { formatRatio } from "../lib/formatRatio";

import type { TemplateVariable } from "../types";

type Props = {
  variable: TemplateVariable;
  value: string;
  onInputClick: () => void;
  onTextChange: (value: string) => void;
  onImageSelect: (file: File) => void;
};

export function TemplateVariableField({
  variable,
  value,
  onInputClick,
  onTextChange,
  onImageSelect,
}: Props) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{variable.label}</span>
      {variable.type === "string" && (
        <Input
          value={value}
          maxLength={variable.maxLength}
          onClick={onInputClick}
          onChange={(event) => onTextChange(event.target.value)}
        />
      )}
      {variable.type === "string" && variable.maxLength !== undefined && (
        <span className="text-muted-foreground text-right text-xs">
          {value.length}/{variable.maxLength}
        </span>
      )}
      {variable.type === "image" && (
        <Input
          type="file"
          accept="image/*"
          onClick={onInputClick}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onImageSelect(file);
          }}
        />
      )}
      {variable.type === "image" && variable.ratio !== undefined && (
        <span className="text-muted-foreground text-xs">
          {formatRatio(variable.ratio)} 비율로 가운데를 기준으로 잘립니다
        </span>
      )}
      {variable.type !== "string" && variable.type !== "image" && (
        <span className="text-destructive text-sm">
          아직 지원하지 않는 입력 종류입니다: {variable.type}
        </span>
      )}
      {variable.description && (
        <span className="text-muted-foreground text-sm">
          {variable.description}
        </span>
      )}
    </label>
  );
}
