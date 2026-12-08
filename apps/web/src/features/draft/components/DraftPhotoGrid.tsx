"use client";

import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SquareMousePointer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { type DraftPhotoSlotStatus } from "@/features/draft/components/DraftPhotoItem";
import { DraftPhotoLabelCard } from "@/features/draft/components/DraftPhotoLabelCard";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
import { cn } from "@/lib/utils";

import type { DraftPhoto } from "@/features/draft/types";
import type { DragEvent } from "react";

export type DraftPhotoGroup = {
  label: string;
  slots: {
    name: string;
    photo: DraftPhoto | null;
    status: DraftPhotoSlotStatus;
    isBlurry?: boolean;
  }[];
};

const DRAG_OVER_DEBOUNCE_MS = 150;

// 라벨 영역에 놓았을 때의 결과를 놓기 전에 알려준다. (채우는 규칙: assignLabelDropSlots)
function getLabelDropHint(group: DraftPhotoGroup): string {
  const emptyCount = group.slots.filter((slot) => slot.photo === null).length;

  return emptyCount > 0
    ? `여기에 놓기 · 빈 칸 ${emptyCount}개부터 채워요`
    : "여기에 놓기 · 1번부터 교체돼요";
}

type Props = {
  groups: DraftPhotoGroup[];
  activeElementName: string | null;
  onSwap: (from: string, to: string) => void;
  onUpload: (label: string, files: File[]) => void;
  onReplace: (photoId: string, file: File) => void;
  onSlotDrop: (slotName: string, files: File[]) => void;
  onLabelDrop: (label: string, files: File[]) => void;
  onSelect: (label: string) => void;
  replacingPhotoIds: ReadonlySet<string>;
  uploadDisabled: boolean;
  // 화면 위로 파일을 끌고 있는지. 이때만 라벨 영역이 놓을 수 있는 곳임을 보여준다.
  isDraggingFile: boolean;
  highlightSlotName?: string | null;
  highlightToken?: number;
};

export function DraftPhotoGrid({
  groups,
  activeElementName,
  onSwap,
  onUpload,
  onReplace,
  onSlotDrop,
  onLabelDrop,
  onSelect,
  replacingPhotoIds,
  uploadDisabled,
  isDraggingFile,
  highlightSlotName,
  highlightToken,
}: Props) {
  const sensors = useSensors(useSensor(PointerSensor));
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [activeSize, setActiveSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [dragOverGroupLabel, setDragOverGroupLabel] = useState<string | null>(
    null,
  );
  const allSlots = groups.flatMap((group) => group.slots);
  const activePhoto =
    allSlots.find((slot) => slot.name === activeLabel)?.photo ?? null;
  const nodesRef = useRef(new Map<string, HTMLElement>());
  const pendingDragOverLabelRef = useRef<string | null>(null);
  const dragOverTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(dragOverTimerRef.current), []);

  // 슬롯과 라벨 경계를 오가면 강조가 깜빡이므로, 같은 대상에 잠시 머문 뒤에만 반영한다.
  // dragover는 계속 오므로 대상이 바뀔 때만 타이머를 다시 건다.
  function scheduleDragOverLabel(label: string | null) {
    if (pendingDragOverLabelRef.current === label) return;
    pendingDragOverLabelRef.current = label;
    clearTimeout(dragOverTimerRef.current);
    dragOverTimerRef.current = setTimeout(
      () => setDragOverGroupLabel(label),
      DRAG_OVER_DEBOUNCE_MS,
    );
  }

  function clearDragOverLabel() {
    clearTimeout(dragOverTimerRef.current);
    pendingDragOverLabelRef.current = null;
    setDragOverGroupLabel(null);
  }

  // 필수 항목이 남은 채로 다음 단계 버튼을 누르면 첫 빈 슬롯으로 스크롤해 잠깐 강조한다.
  useEffect(() => {
    if (!highlightSlotName) return;

    const node = nodesRef.current.get(highlightSlotName);
    if (!node) return;

    node.scrollIntoView?.({ behavior: "smooth", block: "center" });
    node.classList.add("ring-2", "ring-destructive", "ring-offset-2");

    const timer = setTimeout(() => {
      node.classList.remove("ring-2", "ring-destructive", "ring-offset-2");
    }, 1600);

    return () => clearTimeout(timer);
  }, [highlightSlotName, highlightToken]);

  function registerNode(label: string, node: HTMLElement | null) {
    if (node) nodesRef.current.set(label, node);
    else nodesRef.current.delete(label);
  }

  function handleDragStart(event: DragStartEvent) {
    const label = String(event.active.id);
    setActiveLabel(label);

    const rect = nodesRef.current.get(label)?.getBoundingClientRect();
    setActiveSize(rect ? { width: rect.width, height: rect.height } : null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveLabel(null);
    setActiveSize(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    onSwap(String(active.id), String(over.id));
  }

  // 슬롯 자체의 드롭(DraftPhotoItem·DraftPhotoUploader)이 이미 처리했으면 defaultPrevented가 true이므로 건너뛴다.
  function handleGroupDrop(group: DraftPhotoGroup, event: DragEvent) {
    clearDragOverLabel();
    if (event.defaultPrevented || uploadDisabled) return;

    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onLabelDrop(group.label, files);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveLabel(null);
        setActiveSize(null);
      }}
    >
      <div className="flex flex-col gap-3">
        {groups.map((group) => {
          const canDrop = isDraggingFile && !uploadDisabled;
          const isDragOver = canDrop && dragOverGroupLabel === group.label;

          return (
            <div
              key={group.label}
              className={cn(
                "relative rounded-xl",
                // 파일을 끄는 동안 배경이 어두워지므로 흰 테두리로 대비를 준다. (DraftPhotosStep)
                // 놓을 수 있는 라벨은 점선, 올려 둔 라벨은 실선으로 보여준다.
                canDrop &&
                  "outline-2 outline-offset-2 outline-white outline-dashed",
                isDragOver && "outline-solid",
              )}
              onDragOver={(event) => {
                // 슬롯 위에 있으면 슬롯에 놓는 것이므로 라벨 강조를 끈다.
                if (event.defaultPrevented || uploadDisabled) {
                  scheduleDragOverLabel(null);
                  return;
                }
                event.preventDefault();
                scheduleDragOverLabel(group.label);
              }}
              // 카드 안쪽 요소로 옮겨 갈 때도 dragleave가 오므로, 카드 밖으로 나갈 때만 강조를 끈다.
              onDragLeave={(event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && event.currentTarget.contains(next))
                  return;
                scheduleDragOverLabel(null);
              }}
              onDrop={(event) => handleGroupDrop(group, event)}
            >
              <DraftPhotoLabelCard
                label={group.label}
                activeElementName={activeElementName}
                slots={group.slots.map((slot) => ({
                  name: slot.name,
                  caption:
                    group.slots.length === 1
                      ? removeHyphens(group.label)
                      : removeHyphens(slot.name.slice(group.label.length + 1)),
                  photo: slot.photo,
                  status: slot.status,
                  isBlurry: slot.isBlurry,
                }))}
                onUpload={onUpload}
                onReplace={onReplace}
                onSlotDrop={onSlotDrop}
                onSelect={onSelect}
                replacingPhotoIds={replacingPhotoIds}
                uploadDisabled={uploadDisabled}
                registerNode={registerNode}
              />
              {isDragOver && (
                <span className="text-ink pointer-events-none absolute -top-3 right-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md">
                  {getLabelDropHint(group)}
                </span>
              )}
              {/* 라벨 영역에 여러 장을 놓을 수 있다는 것을 드래그 전에 알려준다. 레이아웃을 밀지 않도록 카드 테두리에 띄운다.
                  데스크톱만 드래그앤드랍을 쓰고, 끄는 동안에는 위 말풍선이 대신한다. 슬롯이 1개면 여러 장을 받지 않으므로 숨긴다. */}
              {!isDraggingFile &&
                group.slots.length > 1 &&
                group.slots.some((slot) => slot.name === activeElementName) && (
                  <span className="text-foreground bg-background pointer-events-none absolute -top-2.5 right-3 hidden items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium shadow-sm md:flex">
                    <SquareMousePointer
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    여러 장 끌어다 놓기
                  </span>
                )}
            </div>
          );
        })}
      </div>
      <DragOverlay>
        {activePhoto && activeSize && (
          // 드래그 중인 사진 크기는 런타임에 측정한 값이라 인라인 style로 준다. (디자인 시스템 허용 예외 4)
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activePhoto.url}
            alt=""
            style={{ width: activeSize.width, height: activeSize.height }}
            className="rounded-xl object-cover shadow-lg"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
