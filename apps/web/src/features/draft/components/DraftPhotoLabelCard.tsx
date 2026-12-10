"use client";

import { ChevronDown, SquareMousePointer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CroppedPhotoImage } from "@/features/draft/components/CroppedPhotoImage";
import {
  DraftPhotoItem,
  type DraftPhotoSlotStatus,
} from "@/features/draft/components/DraftPhotoItem";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
import { cn } from "@/lib/utils";

import type { DraftPhoto } from "@/features/draft/types";
import type { DOMAttributes } from "react";

// 이 라벨 영역의 파일 드롭 처리와, 파일을 끄는 동안의 표시. (DraftPhotoGrid)
export type LabelAreaFileDrop = {
  isHighlighted: boolean;
  isOver: boolean;
  hint: string;
  handlers: Pick<
    DOMAttributes<HTMLElement>,
    "onDragOver" | "onDragLeave" | "onDrop"
  >;
};

const LABEL_AREA_HOVER_DEBOUNCE_MS = 100;

// 파일을 끄는 동안 배경이 어두워지므로 흰 테두리로 대비를 준다. (DraftPhotosStep)
// 놓을 수 있는 라벨 영역은 점선, 올려 둔 라벨 영역은 실선으로 보여준다.
function getFileDropClassName(fileDrop: LabelAreaFileDrop | null): string {
  return cn(
    "relative",
    fileDrop?.isHighlighted &&
      "outline-2 outline-offset-2 outline-white outline-dashed",
    fileDrop?.isHighlighted && fileDrop.isOver && "outline-solid",
  );
}

function FileDropHint({ fileDrop }: { fileDrop: LabelAreaFileDrop | null }) {
  if (!fileDrop?.isHighlighted || !fileDrop.isOver) return null;

  return (
    <span className="text-ink pointer-events-none absolute -top-3 right-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md">
      {fileDrop.hint}
    </span>
  );
}

export type DraftPhotoLabelCardSlot = {
  name: string;
  caption: string;
  photo: DraftPhoto | null;
  status: DraftPhotoSlotStatus;
  isBlurry?: boolean;
};

type Props = {
  label: string;
  slots: DraftPhotoLabelCardSlot[];
  activeElementName: string | null;
  onUpload: (name: string, files: File[]) => void;
  onReplace: (photoId: string, file: File) => void;
  onSlotDrop: (name: string, files: File[]) => void;
  onSelect: (name: string) => void;
  onAdjustCrop: (photoId: string) => void;
  // 라벨 영역을 눌러 고른 파일. 라벨 영역에 놓은 것과 같은 규칙으로 채운다.
  onPickLabelFiles: (files: File[]) => void;
  replacingPhotoIds: ReadonlySet<string>;
  uploadDisabled: boolean;
  registerNode: (label: string, node: HTMLElement | null) => void;
  // 화면 위로 파일을 끌고 있는지. 끄는 동안에는 안내 알약 대신 라벨 말풍선이 보인다. (DraftPhotoGrid)
  isDraggingFile: boolean;
  // 이 라벨 영역에 파일을 놓을 수 없으면(슬롯 1개, 업로드 중) null.
  fileDrop: LabelAreaFileDrop | null;
};

const PHOTO_SLOT_SELECTOR = "[data-photo-slot]";

// 포인터가 슬롯 안에 있는지. 슬롯 위에서는 라벨 영역으로 보지 않는다.
function isInsidePhotoSlot(target: EventTarget): boolean {
  return (
    target instanceof Element && target.closest(PHOTO_SLOT_SELECTOR) !== null
  );
}

// 정책: 라벨마다 한 줄로 이름과 현황("2/3장")을 보여주고, 그 라벨의 입력을 슬롯으로 나란히 항상 보여준다.
function resolveStatusText(slots: DraftPhotoLabelCardSlot[]): {
  text: string;
  isFailed: boolean;
} {
  if (slots.some((slot) => slot.status === "uploading")) {
    return { text: "업로드 중...", isFailed: false };
  }
  if (slots.some((slot) => slot.status === "failed")) {
    return { text: "업로드에 실패했어요", isFailed: true };
  }

  const filledCount = slots.filter((slot) => slot.photo !== null).length;
  const text =
    slots.length === 1
      ? `${filledCount} / ${slots.length}`
      : `${filledCount} / ${slots.length}장`;

  return { text, isFailed: false };
}

// 접힌 카드에서 슬롯을 작은 썸네일로 보여준다. 업로드 중·실패·저화질 상태도 함께 보여준다.
function CollapsedSlotThumbnail({ slot }: { slot: DraftPhotoLabelCardSlot }) {
  if (slot.status === "uploading") {
    return <span className="bg-muted size-8 animate-pulse rounded-md" />;
  }
  if (slot.status === "failed") {
    return (
      <span className="border-destructive bg-destructive/5 size-8 rounded-md border-2" />
    );
  }
  if (!slot.photo) {
    return (
      <span className="border-muted-foreground/40 size-8 rounded-md border border-dashed" />
    );
  }

  // 정책: 접힌 라벨 카드의 썸네일은 크롭한 모습으로 보여준다.
  return (
    <CroppedPhotoImage
      src={slot.photo.url}
      crop={slot.photo.crop}
      alt=""
      className={cn(
        "size-8 rounded-md",
        slot.isBlurry && "ring-warning ring-2",
      )}
    />
  );
}

export function DraftPhotoLabelCard({
  label,
  slots,
  activeElementName,
  onUpload,
  onReplace,
  onSlotDrop,
  onSelect,
  onAdjustCrop,
  onPickLabelFiles,
  replacingPhotoIds,
  uploadDisabled,
  registerNode,
  isDraggingFile,
  fileDrop,
}: Props) {
  const labelFileInputRef = useRef<HTMLInputElement>(null);
  const [isLabelAreaHovered, setIsLabelAreaHovered] = useState(false);
  const pendingLabelAreaHoverRef = useRef(false);
  const labelAreaHoverTimerRef =
    useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(labelAreaHoverTimerRef.current), []);

  // 슬롯과 라벨 영역 경계를 오가면 강조가 깜빡이므로, 잠시 머문 뒤에만 반영한다.
  // pointerover는 안쪽 요소를 지날 때마다 오므로 값이 바뀔 때만 타이머를 다시 건다.
  function scheduleLabelAreaHover(isHovered: boolean) {
    if (pendingLabelAreaHoverRef.current === isHovered) return;
    pendingLabelAreaHoverRef.current = isHovered;
    clearTimeout(labelAreaHoverTimerRef.current);
    labelAreaHoverTimerRef.current = setTimeout(
      () => setIsLabelAreaHovered(isHovered),
      LABEL_AREA_HOVER_DEBOUNCE_MS,
    );
  }

  // 라벨 박스를 벗어나면 기다리지 않고 바로 끈다.
  function clearLabelAreaHover() {
    clearTimeout(labelAreaHoverTimerRef.current);
    pendingLabelAreaHoverRef.current = false;
    setIsLabelAreaHovered(false);
  }

  // 정책: 슬롯이 1개인 라벨은 라벨 영역이 아니므로 누르기·호버 강조가 없다.
  const isLabelArea = slots.length > 1;
  const status = resolveStatusText(slots);
  const isSelected = slots.some((slot) => slot.name === activeElementName);
  const statusClassName = status.isFailed
    ? "text-destructive"
    : "text-muted-foreground";

  // 정책: 선택 표시(펼침·접힘, 강조, 흐림)는 웹에만 적용한다. 모바일은 기존 UI를 유지한다.
  return (
    <div className={cn("transition-opacity", !isSelected && "md:opacity-45")}>
      {!isSelected && (
        <button
          type="button"
          onClick={() => onSelect(slots[0].name)}
          {...fileDrop?.handlers}
          className={cn(
            "bg-muted/40 hidden w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left md:flex",
            getFileDropClassName(fileDrop),
          )}
        >
          <FileDropHint fileDrop={fileDrop} />
          <span className="text-base font-semibold break-words">
            {removeHyphens(label)}
          </span>
          <span className={cn("text-sm", statusClassName)}>{status.text}</span>
          <span className="flex flex-1 flex-wrap justify-end gap-1.5">
            {slots.map((slot) => (
              <CollapsedSlotThumbnail key={slot.name} slot={slot} />
            ))}
          </span>
          <ChevronDown
            className="text-muted-foreground size-4 shrink-0"
            aria-hidden="true"
          />
        </button>
      )}
      {/* 정책: 펼친 라벨은 이름과 현황을 라벨 박스 위에 두어, 업로드 영역(라벨 박스)에 포함돼 보이지 않게 한다. */}
      <div className={cn("flex flex-col gap-2", !isSelected && "md:hidden")}>
        <div className="flex items-baseline gap-2.5 px-1">
          <span className="text-lg font-semibold break-words">
            {removeHyphens(label)}
          </span>
          <span className={cn("text-base", statusClassName)}>
            {status.text}
          </span>
        </div>
        {/* 라벨 영역: 라벨 박스에서 슬롯 바깥 부분. 누르면 여러 장을 골라 이 라벨에 채운다.
            포인터가 슬롯 위에 있으면 슬롯 강조만 보이도록 라벨 영역 강조를 끈다. */}
        <div
          role={isLabelArea ? "group" : undefined}
          aria-label={
            isLabelArea ? `${removeHyphens(label)} 라벨 영역` : undefined
          }
          onPointerOver={(event) =>
            scheduleLabelAreaHover(
              isLabelArea &&
                !uploadDisabled &&
                !isInsidePhotoSlot(event.target),
            )
          }
          onPointerLeave={clearLabelAreaHover}
          onClick={(event) => {
            if (!isLabelArea || uploadDisabled) return;
            if (isInsidePhotoSlot(event.target)) return;
            labelFileInputRef.current?.click();
          }}
          {...fileDrop?.handlers}
          className={cn(
            "bg-muted/40 md:bg-muted flex flex-wrap items-center gap-2 rounded-xl border-2 border-transparent p-4",
            isLabelAreaHovered &&
              "border-foreground cursor-pointer border-dashed",
            getFileDropClassName(fileDrop),
          )}
        >
          <FileDropHint fileDrop={fileDrop} />
          {slots.map((slot) => {
            const isSlotSelected = slot.name === activeElementName;

            // 정책: 선택 슬롯은 검은 계열 테두리로 표시한다. 채워진 슬롯은 사진과 테두리 사이에 흰 간격을 둔다.
            // 빈 슬롯은 점선 테두리를 실선으로 바꾼다. (DraftPhotoUploader) 업로드 중·실패는 상태 표시를 두고 바깥에 테두리를 둔다.
            return (
              <div
                key={slot.name}
                data-photo-slot
                data-selected={isSlotSelected || undefined}
                className={cn(
                  "relative h-20 w-20 shrink-0 rounded-xl",
                  isSlotSelected &&
                    slot.photo &&
                    "md:ring-foreground md:ring-2 md:ring-offset-2",
                  isSlotSelected &&
                    !slot.photo &&
                    slot.status !== "empty" &&
                    "md:ring-foreground md:ring-2",
                )}
              >
                <DraftPhotoItem
                  label={slot.name}
                  caption={slot.caption}
                  photo={slot.photo}
                  status={slot.status}
                  isBlurry={slot.isBlurry}
                  isReplacing={
                    !!slot.photo && replacingPhotoIds.has(slot.photo.id)
                  }
                  onReplace={(file) => {
                    if (slot.photo) onReplace(slot.photo.id, file);
                  }}
                  onUpload={(files) => onUpload(slot.name, files)}
                  onDropFiles={(files) => onSlotDrop(slot.name, files)}
                  onSelect={() => onSelect(slot.name)}
                  onAdjustCrop={() => {
                    if (slot.photo) onAdjustCrop(slot.photo.id);
                  }}
                  isSelected={isSlotSelected}
                  uploadDisabled={uploadDisabled}
                  registerNode={registerNode}
                />
              </div>
            );
          })}
          {/* 정책: 슬롯이 라벨 박스를 채워도 눌러지는 곳이 보이도록 슬롯 옆에 안내 알약을 둔다.
              슬롯이 2개 이상인 라벨, 파일을 끌기 전, 데스크톱에서만 보여주고, 라벨 영역에 올리면 진하게 강조한다. */}
          {isLabelArea && !isDraggingFile && (
            <span
              className={cn(
                "ml-auto hidden h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors md:inline-flex",
                isLabelAreaHovered
                  ? "bg-foreground text-background"
                  : "bg-foreground/10 text-foreground",
              )}
            >
              <SquareMousePointer
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              여러 장 끌어다 놓기
            </span>
          )}
        </div>
        {/* 라벨 영역 안에 두면 click()이 라벨 영역 클릭으로 다시 올라오므로 바깥에 둔다. */}
        {isLabelArea && (
          <input
            ref={labelFileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            aria-label={`${removeHyphens(label)} 사진 여러 장 선택`}
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length > 0) onPickLabelFiles(files);
              event.target.value = "";
            }}
          />
        )}
      </div>
    </div>
  );
}
