"use client";

import { AlertCircle, ImagePlus, Plus } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Variant = "default" | "uploading" | "failed";

type Props = {
  onSelect: (files: File[]) => void;
  onDrop: (files: File[]) => void;
  disabled: boolean;
  variant?: Variant;
  isSelected?: boolean;
};

const VARIANT_LABEL: Record<Variant, string> = {
  default: "사진 선택",
  uploading: "업로드 중",
  failed: "다시 시도",
};

export function DraftPhotoUploader({
  onSelect,
  onDrop,
  disabled,
  variant = "default",
  isSelected,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <button
      type="button"
      aria-label={VARIANT_LABEL[variant]}
      disabled={disabled}
      onClick={() => inputRef.current?.click()}
      onDragOver={(event) => {
        if (disabled) return;
        event.preventDefault();
        setIsDragOver(true);
      }}
      // 슬롯 안쪽 요소로 옮겨 갈 때도 dragleave가 오므로, 슬롯 밖으로 나갈 때만 강조를 끈다.
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setIsDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragOver(false);
        if (disabled) return;
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0) onDrop(files);
      }}
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl text-base font-medium transition-colors",
        variant === "default" &&
          cn(
            "text-muted-foreground border-2 border-dashed",
            isSelected && "md:border-foreground md:border-solid",
            disabled
              ? "cursor-not-allowed opacity-50"
              : "hover:border-muted-foreground hover:text-foreground hover:bg-muted",
            isDragOver && !disabled && "bg-muted text-foreground text-xs",
          ),
        variant === "uploading" &&
          "bg-muted text-muted-foreground cursor-not-allowed text-sm",
        variant === "failed" &&
          "border-destructive bg-destructive/5 text-destructive border-2 text-sm",
      )}
    >
      {/* 파일을 끄는 동안의 강조는 선택 표시(테두리)와 구분되도록 칸 안을 채우고 문구로 보여준다. */}
      {variant === "default" &&
        (isDragOver && !disabled ? (
          <>
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            여기에 놓기
          </>
        ) : (
          <Plus className="h-5 w-5" aria-hidden="true" />
        ))}
      {variant === "failed" && (
        <>
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          {VARIANT_LABEL.failed}
        </>
      )}
      {variant === "uploading" && "업로드 중..."}
      {/* 정책: 슬롯은 클릭해 고를 때도 1장만 받는다. 여러 장은 라벨 영역 드롭이나 한꺼번에 올리기로 받는다. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) onSelect(files);
          event.target.value = "";
        }}
      />
    </button>
  );
}
