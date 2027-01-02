"use client";

import { useEffect, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scissors,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ClipSegmentDialog } from "@/features/draft/components/ClipSegmentDialog";
import { ALLOWED_CLIP_MIME_TYPES } from "@/features/draft/constants";
import { useDraftClipSlot } from "@/features/draft/hooks/useDraftClipSlot";
import { cn } from "@/lib/utils";

import type { DraftClipSlotStatus } from "@/features/draft/hooks/useDraftClipSlot";
import type { DraftClip } from "@/features/draft/types";
import type { TemplateClipElement } from "@/features/template/types";

type Props = {
  draftId: string;
  element: TemplateClipElement;
  clip: DraftClip | null;
  isSelected: boolean;
  onSelect: () => void;
  // 값이 바뀔 때마다 이 자리로 스크롤해 잠깐 강조한다. 강조하지 않으면 null
  highlightToken: number | null;
};

const STATUS_TEXT: Record<DraftClipSlotStatus, string> = {
  empty: "영상을 올려 주세요",
  uploading: "업로드 중",
  trimming: "자르는 중",
  ready: "완료",
  failed: "실패했어요",
};

const HIGHLIGHT_CLASS_NAMES = [
  "ring-2",
  "ring-destructive",
  "ring-offset-2",
] as const;
const HIGHLIGHT_DURATION_MS = 1600;

function StatusIcon({ status }: { status: DraftClipSlotStatus }) {
  if (status === "uploading" || status === "trimming") {
    return <Loader2 className="size-4 animate-spin" aria-hidden="true" />;
  }
  if (status === "ready") {
    return <CheckCircle2 className="text-success size-4" aria-hidden="true" />;
  }
  if (status === "failed") {
    return <AlertCircle className="size-4" aria-hidden="true" />;
  }

  return null;
}

// 클립 자리 하나. 상태와 할 수 있는 동작을 보여준다.
export function DraftClipCard({
  draftId,
  element,
  clip,
  isSelected,
  onSelect,
  highlightToken,
}: Props) {
  const slotRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    status,
    progress,
    isSaving,
    selectFile,
    retry,
    openSegmentDialog,
    segmentSource,
    refreshSegmentUrl,
    closeSegmentDialog,
  } = useDraftClipSlot({ draftId, element, clip });

  useEffect(() => {
    const node = slotRef.current;
    if (highlightToken === null || !node) return;

    node.scrollIntoView?.({ behavior: "smooth", block: "center" });
    node.classList.add(...HIGHLIGHT_CLASS_NAMES);
    const timer = setTimeout(
      () => node.classList.remove(...HIGHLIGHT_CLASS_NAMES),
      HIGHLIGHT_DURATION_MS,
    );

    return () => clearTimeout(timer);
  }, [highlightToken]);

  function openFilePicker() {
    inputRef.current?.click();
  }

  return (
    <section
      aria-label={element.label}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2 transition-opacity",
        !isSelected && "md:opacity-45 md:hover:opacity-100",
      )}
    >
      <div className="flex items-baseline gap-2.5 px-1">
        <span className="text-lg font-semibold break-words">
          {element.label}
        </span>
        <span className="text-muted-foreground text-base">
          영상 {element.duration}초
        </span>
      </div>
      <div className="bg-muted/40 md:bg-muted flex items-center gap-4 rounded-xl p-4">
        <button
          ref={slotRef}
          type="button"
          aria-label={clip ? `${element.label} 선택` : "영상 선택"}
          disabled={!clip && isSaving}
          // 채운 자리를 누르면 미리보기 위치만 옮기고, 교체는 버튼으로 한다.
          onClick={clip ? undefined : openFilePicker}
          className={cn(
            "text-muted-foreground relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl",
            !clip &&
              "enabled:hover:border-muted-foreground enabled:hover:text-foreground border-2 border-dashed",
            !clip && status === "failed" && "border-destructive border-solid",
            isSelected && "md:ring-foreground md:ring-2 md:ring-offset-2",
          )}
        >
          {clip ? (
            <video
              key={`${clip.url} ${clip.startTime}`}
              // #t를 붙이면 재생하지 않아도 그 시점의 장면을 보여준다.
              src={`${clip.url}#t=${clip.startTime}`}
              muted
              playsInline
              preload="metadata"
              className="size-full object-cover"
            />
          ) : (
            <Film className="size-6" aria-hidden="true" />
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <p
            role="status"
            className={cn(
              "mr-auto flex items-center gap-1.5 text-base font-medium tabular-nums",
              status === "failed" && "text-destructive",
              status === "empty" && "text-muted-foreground",
            )}
          >
            <StatusIcon status={status} />
            {STATUS_TEXT[status]}
            {status === "uploading" && ` ${progress}%`}
          </p>
          {status === "failed" && (
            <Button size="sm" disabled={isSaving} onClick={retry}>
              <RotateCcw aria-hidden="true" />
              다시 시도
            </Button>
          )}
          {clip && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={openSegmentDialog}
              >
                <Scissors aria-hidden="true" />
                구간 조정
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={openFilePicker}
              >
                <RefreshCw aria-hidden="true" />
                교체
              </Button>
            </>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_CLIP_MIME_TYPES.join(",")}
        aria-label={`${element.label} 영상 파일`}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void selectFile(file);
          event.target.value = "";
        }}
      />
      <ClipSegmentDialog
        source={segmentSource}
        element={element}
        onRefreshUrl={refreshSegmentUrl}
        onConfirm={closeSegmentDialog}
        onClose={() => closeSegmentDialog(null)}
      />
    </section>
  );
}
