"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { useRef, useState } from "react";

import { CroppedPhotoImage } from "@/features/draft/components/CroppedPhotoImage";
import { DraftPhotoUploader } from "@/features/draft/components/DraftPhotoUploader";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
import { cn } from "@/lib/utils";

import type { DraftPhoto } from "@/features/draft/types";

export type DraftPhotoSlotStatus = "empty" | "uploading" | "failed";

type Props = {
  label: string;
  caption?: string;
  photo: DraftPhoto | null;
  status: DraftPhotoSlotStatus;
  isBlurry?: boolean;
  onReplace: (file: File) => void;
  onUpload: (files: File[]) => void;
  onDropFiles: (files: File[]) => void;
  onSelect: () => void;
  onAdjustCrop: () => void;
  isSelected?: boolean;
  isReplacing: boolean;
  uploadDisabled: boolean;
  registerNode: (label: string, node: HTMLElement | null) => void;
};

export function DraftPhotoItem({
  label,
  caption,
  photo,
  status,
  isBlurry,
  onReplace,
  onUpload,
  onDropFiles,
  onSelect,
  onAdjustCrop,
  isSelected,
  isReplacing,
  uploadDisabled,
  registerNode,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  const draggable = useDraggable({ id: label, disabled: !photo });
  const droppable = useDroppable({ id: label });
  const displayCaption = caption ?? removeHyphens(label);

  function setNodeRef(node: HTMLElement | null) {
    draggable.setNodeRef(node);
    droppable.setNodeRef(node);
    registerNode(label, node);
  }

  if (!photo) {
    return (
      <div
        ref={setNodeRef}
        onClick={onSelect}
        className={cn(
          "relative aspect-square rounded-xl",
          droppable.isOver && "ring-foreground ring-2",
        )}
      >
        <DraftPhotoUploader
          onSelect={onUpload}
          onDrop={onDropFiles}
          disabled={uploadDisabled || status === "uploading"}
          isSelected={isSelected}
          variant={
            status === "uploading"
              ? "uploading"
              : status === "failed"
                ? "failed"
                : "default"
          }
        />
      </div>
    );
  }

  const dropDisabled = uploadDisabled || isReplacing;

  // 정책: 사진이 있는 슬롯에 파일을 놓으면 그 사진을 교체한다.
  // 처리한 드롭은 preventDefault로 표시해 라벨 영역·화면 전체 드롭이 다시 처리하지 않게 한다.
  return (
    <div
      ref={setNodeRef}
      onClick={onSelect}
      onDragOver={(event) => {
        if (dropDisabled) return;
        event.preventDefault();
        setIsFileDragOver(true);
      }}
      // 슬롯 안쪽 요소로 옮겨 갈 때도 dragleave가 오므로, 슬롯 밖으로 나갈 때만 강조를 끈다.
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setIsFileDragOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsFileDragOver(false);
        if (dropDisabled) return;
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0) onDropFiles(files);
      }}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-xl border",
        draggable.isDragging && "opacity-50",
        droppable.isOver && "ring-foreground ring-2",
      )}
    >
      {/* 정책: 슬롯 썸네일은 크롭한 모습으로 보여준다. 정사각형 슬롯 안에 크롭 영역 전체를 맞춘다. */}
      <CroppedPhotoImage
        src={photo.url}
        crop={photo.crop}
        alt={displayCaption}
        className="h-full w-full"
      />
      <div
        {...draggable.attributes}
        {...draggable.listeners}
        className="bg-ink/50 absolute inset-x-0 top-0 z-10 flex h-6 cursor-grab items-center justify-center text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
      >
        ⠿
      </div>
      {isBlurry && (
        <span
          title="해상도가 낮아 화질이 흐릴 수 있습니다."
          className="bg-warning text-warning-foreground absolute top-1 left-1 rounded-sm px-1 py-0.5 text-xs leading-none font-bold"
        >
          저화질
        </span>
      )}
      <CheckCircle2
        className="bg-success text-success-foreground absolute right-1 bottom-1 h-5 w-5 rounded-full"
        aria-hidden="true"
      />
      {isReplacing ? (
        <div className="bg-ink/55 absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">
          교체 중...
        </div>
      ) : (
        <div className="bg-ink/55 absolute inset-0 flex flex-col items-stretch justify-center text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 has-focus-visible:opacity-100">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="py-1.5 hover:underline"
          >
            다시 올리기
          </button>
          <button
            type="button"
            onClick={onAdjustCrop}
            className="py-1.5 hover:underline"
          >
            크롭 조정
          </button>
        </div>
      )}
      {/* 파일을 끄는 동안의 강조는 선택 표시(테두리)와 구분되도록 슬롯 안을 덮고, 놓으면 교체된다는 것을 보여준다. */}
      {isFileDragOver && (
        <div className="bg-ink/60 pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs font-medium text-white">
          <RefreshCw className="h-5 w-5" aria-hidden="true" />
          교체
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onReplace(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
