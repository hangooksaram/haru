"use client";

import { useState } from "react";

import { assignLabelDropSlots } from "@/features/draft/lib/assignLabelDropSlots";

import type { DraftPhotoGroup } from "@/features/draft/components/DraftPhotoGrid";
import type { PhotoDropAssignment } from "@/features/draft/lib/assignLabelDropSlots";

type DropNotice = { rejectedCount: number; isSlotOverflow: boolean };

type Params = {
  groups: DraftPhotoGroup[];
  onUpload: (slotName: string, files: File[], notes: string[]) => void;
  onReplace: (photoId: string, file: File) => void;
  onNotice: (message: string) => void;
};

// 확인 창 안에서는 아직 반영 전이므로 "못해요", 반영 후 화면에서는 "못했습니다"로 안내한다.
function getDropNotes(
  { rejectedCount, isSlotOverflow }: DropNotice,
  placement: "dialog" | "inline",
): string[] {
  const notes: string[] = [];
  if (isSlotOverflow) {
    notes.push(
      "슬롯에는 1장만 올릴 수 있어요. 여러 장은 라벨 영역에 놓아 주세요.",
    );
  }
  if (rejectedCount > 0) {
    notes.push(
      placement === "dialog"
        ? `${rejectedCount}장은 남은 자리가 없어 올리지 못해요.`
        : `${rejectedCount}장은 남은 자리가 없어 올리지 못했습니다.`,
    );
  }
  return notes;
}

// 슬롯이나 라벨 영역에 놓은 사진을 어느 슬롯에 넣을지 정하고, 교체가 있으면 확인받은 뒤 반영한다.
export function useDraftPhotoDrop({
  groups,
  onUpload,
  onReplace,
  onNotice,
}: Params) {
  const [pendingDrop, setPendingDrop] = useState<{
    assignments: PhotoDropAssignment[];
    notice: DropNotice;
  } | null>(null);

  // 빈 슬롯은 그 라벨의 빈 슬롯 수만큼만 보내므로, 첫 빈 슬롯을 지정해 한 번에 올리면 그 라벨 안에만 채워진다.
  function applyDrop(assignments: PhotoDropAssignment[], notes: string[]) {
    const uploads = assignments.filter((item) => item.replacePhotoId === null);

    assignments.forEach((item) => {
      if (item.replacePhotoId) onReplace(item.replacePhotoId, item.file);
    });
    if (uploads.length > 0) {
      onUpload(
        uploads[0].slotName,
        uploads.map((item) => item.file),
        notes,
      );
      return;
    }
    if (notes.length > 0) onNotice(notes.join(" "));
  }

  // 정책: 드롭으로 기존 사진이 교체되면 반영 전에 확인받는다. 이때 안내는 확인 창 안에 보여주므로
  // 확인 후에는 화면에 다시 띄우지 않는다. 확인 창이 없으면 안내를 화면에 보여준다.
  function requestDrop(assignments: PhotoDropAssignment[], notice: DropNotice) {
    if (assignments.some((item) => item.replacePhotoId !== null)) {
      setPendingDrop({ assignments, notice });
      return;
    }
    applyDrop(assignments, getDropNotes(notice, "inline"));
  }

  // 정책: 슬롯에 놓으면 1장만 반영한다. 여러 장은 라벨 영역에 놓을 때만 받는다.
  function handleSlotDrop(slotName: string, files: File[]) {
    const slot = groups
      .flatMap((group) => group.slots)
      .find((item) => item.name === slotName);
    if (!slot) return;

    requestDrop(
      [{ slotName, replacePhotoId: slot.photo?.id ?? null, file: files[0] }],
      { rejectedCount: 0, isSlotOverflow: files.length > 1 },
    );
  }

  function handleLabelDrop(groupId: string, files: File[]) {
    const group = groups.find((item) => item.id === groupId);
    if (!group) return;

    const { assignments, rejectedCount } = assignLabelDropSlots(
      group.slots,
      files,
    );
    requestDrop(assignments, { rejectedCount, isSlotOverflow: false });
  }

  function confirmReplace() {
    if (pendingDrop) applyDrop(pendingDrop.assignments, []);
    setPendingDrop(null);
  }

  function cancelReplace() {
    setPendingDrop(null);
  }

  return {
    handleSlotDrop,
    handleLabelDrop,
    // 확인을 기다리는 교체가 없으면 null
    replaceCount: pendingDrop
      ? pendingDrop.assignments.filter((item) => item.replacePhotoId !== null)
          .length
      : null,
    replaceNotes: pendingDrop ? getDropNotes(pendingDrop.notice, "dialog") : [],
    confirmReplace,
    cancelReplace,
  };
}
