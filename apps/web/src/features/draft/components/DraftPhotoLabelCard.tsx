"use client";

import { ChevronDown } from "lucide-react";

import {
  DraftPhotoItem,
  type DraftPhotoSlotStatus,
} from "@/features/draft/components/DraftPhotoItem";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
import { cn } from "@/lib/utils";

import type { DraftPhoto } from "@/features/draft/types";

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
  replacingPhotoIds: ReadonlySet<string>;
  uploadDisabled: boolean;
  registerNode: (label: string, node: HTMLElement | null) => void;
};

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
      ? `${filledCount}/${slots.length}`
      : `${filledCount}/${slots.length}장`;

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

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={slot.photo.url}
      alt=""
      className={cn(
        "size-8 rounded-md object-cover",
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
  replacingPhotoIds,
  uploadDisabled,
  registerNode,
}: Props) {
  const status = resolveStatusText(slots);
  const isSelected = slots.some((slot) => slot.name === activeElementName);
  const statusClassName = status.isFailed
    ? "text-destructive"
    : "text-muted-foreground";

  // 정책: 선택 표시(펼침·접힘, 강조, 흐림)는 웹에만 적용한다. 모바일은 기존 UI를 유지한다.
  return (
    <div
      className={cn(
        "bg-muted/40 rounded-xl p-3 transition-[opacity,background-color]",
        isSelected ? "md:bg-muted" : "md:opacity-45",
      )}
    >
      {!isSelected && (
        <button
          type="button"
          onClick={() => onSelect(slots[0].name)}
          className="hidden w-full cursor-pointer items-center gap-3 text-left md:flex"
        >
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
      <div
        className={cn(
          "flex items-center justify-start gap-4",
          !isSelected && "md:hidden",
        )}
      >
        <div className="flex min-w-32 shrink-0 flex-col gap-1">
          <span className="text-lg font-semibold break-words">
            {removeHyphens(label)}
          </span>
          <span className={cn("text-base", statusClassName)}>
            {status.text}
          </span>
        </div>
        <div className="flex flex-wrap justify-start gap-2">
          {slots.map((slot) => {
            const isSlotSelected = slot.name === activeElementName;

            // 정책: 선택 슬롯은 검은 계열 테두리로 표시한다. 채워진 슬롯은 사진과 테두리 사이에 흰 간격을 둔다.
            // 빈 슬롯은 점선 테두리를 실선으로 바꾼다. (DraftPhotoUploader) 업로드 중·실패는 상태 표시를 두고 바깥에 테두리를 둔다.
            return (
              <div
                key={slot.name}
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
                  isSelected={isSlotSelected}
                  uploadDisabled={uploadDisabled}
                  registerNode={registerNode}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
