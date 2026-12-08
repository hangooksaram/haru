"use client";

import { AlertCircle, Plus } from "lucide-react";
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
      onDragLeave={() => setIsDragOver(false)}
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
            isDragOver &&
              !disabled &&
              "border-primary text-primary bg-primary/5",
          ),
        variant === "uploading" &&
          "bg-muted text-muted-foreground cursor-not-allowed text-sm",
        variant === "failed" &&
          "border-destructive bg-destructive/5 text-destructive border-2 text-sm",
      )}
    >
      {variant === "default" && <Plus className="h-5 w-5" aria-hidden="true" />}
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
