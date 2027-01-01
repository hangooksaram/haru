"use client";

import { useEffect, useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  useSaveDraftClip,
  useUpdateDraftClipStartTime,
} from "@/features/draft/hooks/useSaveDraftClip";
import {
  assertClipLongEnough,
  assertClipNotTooLong,
  isClipLongerThanSlot,
} from "@/features/draft/lib/assertClipLongEnough";
import { assertValidClipFile } from "@/features/draft/lib/assertValidClipFile";
import { draftQueryKey } from "@/features/draft/lib/draftQueryKey";
import { readClipDuration } from "@/features/draft/lib/readClipDuration";
import { showAutosaveIntroOnce } from "@/features/draft/lib/showAutosaveIntroOnce";
import { useBeforeUnloadWarning } from "@/hooks/useBeforeUnloadWarning";

import type { ClipUpload } from "@/features/draft/hooks/useSaveDraftClip";
import type { DraftClip } from "@/features/draft/types";
import type { TemplateClipElement } from "@/features/template/types";

export type DraftClipSlotStatus =
  "empty" | "uploading" | "trimming" | "ready" | "failed";

type Params = {
  draftId: string;
  element: TemplateClipElement;
  clip: DraftClip | null;
};

// 정책: 새로 올리거나 교체한 영상은 앞부분이 기본 구간이다.
const DEFAULT_START_TIME = 0;

function resolveStatus(
  clip: DraftClip | null,
  isUploading: boolean,
  isUploadFailed: boolean,
): DraftClipSlotStatus {
  if (isUploading) return "uploading";
  if (clip) return clip.trimStatus;

  return isUploadFailed ? "failed" : "empty";
}

// 클립 자리 하나의 업로드·교체·구간 선택·다시 시도를 관리한다.
export function useDraftClipSlot({ draftId, element, clip }: Params) {
  const queryClient = useQueryClient();
  const save = useSaveDraftClip(draftId, element.id);
  const updateStartTime = useUpdateDraftClipStartTime(draftId, element.id);
  const [progress, setProgress] = useState(0);
  const [failedUpload, setFailedUpload] = useState<ClipUpload | null>(null);
  // 구간을 고르는 중인 새 영상. 저장하기 전이라 내 컴퓨터의 파일을 바로 재생한다.
  const [newClipUrl, setNewClipUrl] = useState<string | null>(null);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const finishPickingRef = useRef<((startTime: number) => void) | null>(null);

  useBeforeUnloadWarning(save.isPending || updateStartTime.isPending);

  // 구간을 고르다 화면을 벗어나도 창을 닫은 것과 같이 앞부분으로 저장한다.
  useEffect(() => () => finishPickingRef.current?.(DEFAULT_START_TIME), []);

  function pickStartTime(file: File): Promise<number> {
    const url = URL.createObjectURL(file);
    setNewClipUrl(url);

    return new Promise((resolve) => {
      finishPickingRef.current = (startTime) => {
        finishPickingRef.current = null;
        URL.revokeObjectURL(url);
        resolve(startTime);
      };
    });
  }

  function upload(input: ClipUpload) {
    setProgress(0);
    setFailedUpload(null);
    save.mutate(
      { ...input, onProgress: setProgress },
      {
        // 정책: 교체에 실패하면 원래 클립을 그대로 두므로 실패한 자리로 표시하지 않는다.
        onError: () => {
          if (!clip) setFailedUpload(input);
        },
      },
    );
  }

  async function selectFile(file: File) {
    try {
      assertValidClipFile({ contentType: file.type, size: file.size });
      const duration = await readClipDuration(file);
      assertClipLongEnough(duration, element.duration);
      assertClipNotTooLong(duration);

      showAutosaveIntroOnce();
      // 정책: 자리와 길이가 같은 영상이면 구간 선택 창을 열지 않는다.
      const startTime = isClipLongerThanSlot(duration, element.duration)
        ? pickStartTime(file)
        : Promise.resolve(DEFAULT_START_TIME);
      upload({ file, startTime });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "영상을 읽지 못했습니다.",
      );
    }
  }

  function retry() {
    if (failedUpload) upload(failedUpload);
    else if (clip) updateStartTime.mutate(clip.startTime);
  }

  function closeSegmentDialog(startTime: number | null) {
    if (newClipUrl !== null) {
      // 정책: 새로 올리거나 교체한 영상의 창을 완료 없이 닫으면 앞부분을 구간으로 저장한다.
      finishPickingRef.current?.(startTime ?? DEFAULT_START_TIME);
      setNewClipUrl(null);
      return;
    }

    setIsAdjusting(false);
    // 정책: 구간 조정 창을 완료 없이 닫으면 이전 구간을 유지한다.
    if (startTime === null || startTime === clip?.startTime) return;

    showAutosaveIntroOnce();
    updateStartTime.mutate(startTime);
  }

  // 저장한 클립의 주소는 1시간 뒤 만료되므로 시안을 다시 조회해 새 주소를 받는다.
  async function refreshSegmentUrl() {
    if (newClipUrl !== null) return;

    await queryClient.refetchQueries({ queryKey: draftQueryKey(draftId) });
  }

  function getSegmentSource() {
    if (newClipUrl !== null) {
      return { url: newClipUrl, startTime: DEFAULT_START_TIME, isNew: true };
    }
    if (isAdjusting && clip) {
      return { url: clip.url, startTime: clip.startTime, isNew: false };
    }

    return null;
  }

  return {
    status: resolveStatus(clip, save.isPending, failedUpload !== null),
    progress,
    isSaving: save.isPending || updateStartTime.isPending,
    selectFile,
    retry,
    openSegmentDialog: () => setIsAdjusting(true),
    segmentSource: getSegmentSource(),
    refreshSegmentUrl,
    closeSegmentDialog,
  };
}
