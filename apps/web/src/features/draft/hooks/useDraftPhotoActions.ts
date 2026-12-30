"use client";

import { useRef, useState } from "react";

import { useReplaceDraftPhoto } from "@/features/draft/hooks/useReplaceDraftPhoto";
import { useSwapDraftPhotos } from "@/features/draft/hooks/useSwapDraftPhotos";
import { useUpdateDraftPhotoCrop } from "@/features/draft/hooks/useUpdateDraftPhotoCrop";
import { useUploadDraftPhotos } from "@/features/draft/hooks/useUploadDraftPhotos";
import { resolveEmptyPhotoLabels } from "@/features/draft/lib/resolveEmptyPhotoLabels";
import { showAutosaveIntroOnce } from "@/features/draft/lib/showAutosaveIntroOnce";
import { useBeforeUnloadWarning } from "@/hooks/useBeforeUnloadWarning";

import type { DraftTextSaveStatus } from "@/features/draft/hooks/useDraftTexts";
import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { TemplatePhotoElement } from "@/features/template/types";

type Params = {
  draftId: string;
  photos: DraftPhoto[];
  photoElements: TemplatePhotoElement[];
  // 사진 항목 id → ratio
  ratioByName: ReadonlyMap<string, number>;
};

// 사진 업로드·교체·순서 변경·위치 조정을 저장하고, 화면에 보여줄 안내와 슬롯별 상태를 관리한다.
// 네 가지 저장이 안내 문구와 저장 상태를 함께 쓰므로 한 훅에 둔다.
export function useDraftPhotoActions({
  draftId,
  photos,
  photoElements,
  ratioByName,
}: Params) {
  const [message, setMessage] = useState<string | null>(null);
  const [replacingPhotoIds, setReplacingPhotoIds] = useState<Set<string>>(
    new Set(),
  );
  const [uploadingLabels, setUploadingLabels] = useState<Set<string>>(
    new Set(),
  );
  const [failedLabels, setFailedLabels] = useState<Set<string>>(new Set());
  // 저화질 경고는 서버에 저장하지 않으므로 이번 방문에서 올린 사진에만 표시한다.
  // 순서를 바꾸거나 바꾸기에 실패해 되돌아와도 사진을 따라가도록 슬롯이 아니라 사진 id로 기억한다.
  const [blurryPhotoIds, setBlurryPhotoIds] = useState<Set<string>>(new Set());
  const [hasReplaceFailed, setHasReplaceFailed] = useState(false);
  const pendingUploadLabelsRef = useRef<string[]>([]);

  const upload = useUploadDraftPhotos(draftId);
  const replace = useReplaceDraftPhoto(draftId);
  const swap = useSwapDraftPhotos(draftId);
  const updateCrop = useUpdateDraftPhotoCrop(draftId);
  const isPhotoSaving = [upload, replace, swap, updateCrop].some(
    (mutation) => mutation.isPending,
  );

  useBeforeUnloadWarning(isPhotoSaving);

  // 새 저장을 시작할 때 이전 안내와 교체 실패 표시를 지운다.
  function clearSaveNotice() {
    setMessage(null);
    setHasReplaceFailed(false);
  }

  function markBlurry(photoIds: string[], isBlurry: boolean) {
    setBlurryPhotoIds((prev) => {
      const next = new Set(prev);
      photoIds.forEach((id) => (isBlurry ? next.add(id) : next.delete(id)));
      return next;
    });
  }

  function clearPendingLabels(labelsToClear: string[]) {
    setUploadingLabels((prev) => {
      const next = new Set(prev);
      labelsToClear.forEach((name) => next.delete(name));
      return next;
    });
  }

  function markUploading(labelsToMark: string[]) {
    pendingUploadLabelsRef.current = labelsToMark;
    setUploadingLabels((prev) => new Set([...prev, ...labelsToMark]));
    setFailedLabels((prev) => {
      const next = new Set(prev);
      labelsToMark.forEach((name) => next.delete(name));
      return next;
    });
  }

  function handleUpload(
    label: string | undefined,
    files: File[],
    extraNotes: string[] = [],
  ) {
    clearSaveNotice();
    showAutosaveIntroOnce();

    // 서버 배정은 사진 처리가 끝난 뒤에 오므로, 같은 규칙으로 미리 계산한 슬롯에 바로 로딩을 표시한다.
    // 배정 결과가 오면 실제 슬롯으로 바꾼다.
    const predicted = resolveEmptyPhotoLabels(
      photoElements,
      photos.map((photo) => photo.name),
      label,
    ).slice(0, files.length);
    markUploading(predicted);
    let isAssigned = false;

    upload.mutate(
      {
        label,
        files,
        ratioByName,
        onLabelsAssigned: (assigned) => {
          isAssigned = true;
          clearPendingLabels(predicted);
          markUploading(assigned);
        },
      },
      {
        onSuccess: (result) => {
          clearPendingLabels(pendingUploadLabelsRef.current);
          setFailedLabels((prev) => new Set([...prev, ...result.failedLabels]));
          markBlurry(
            result.added
              .filter((photo) => result.blurryLabels.includes(photo.name))
              .map((photo) => photo.id),
            true,
          );

          const notes = [...extraNotes];
          if (result.rejectedCount > 0) {
            notes.push(
              `${result.rejectedCount}장은 남은 자리가 없어 올리지 못했습니다.`,
            );
          }
          if (result.failedLabels.length > 0) {
            notes.push(
              `${result.failedLabels.length}장은 업로드에 실패했습니다. 다시 시도해 주세요.`,
            );
          }
          if (result.blurryLabels.length > 0) {
            notes.push(
              `${result.blurryLabels.length}장은 해상도가 낮아 화질이 흐릴 수 있습니다. (저화질 표시)`,
            );
          }
          if (notes.length > 0) setMessage(notes.join(" "));
        },
        onError: (error) => {
          clearPendingLabels(pendingUploadLabelsRef.current);
          // 서버 배정 전(사진 처리·URL 발급)에 실패하면 어느 슬롯도 올라가지 않았으므로 빈 슬롯으로 되돌린다.
          if (isAssigned) {
            setFailedLabels(
              (prev) => new Set([...prev, ...pendingUploadLabelsRef.current]),
            );
          }
          setMessage(
            error instanceof Error ? error.message : "업로드에 실패했습니다.",
          );
        },
      },
    );
  }

  // 라벨 영역 드롭은 여러 장을 한꺼번에 교체할 수 있다. mutate의 콜백은 마지막 호출만 실행되므로
  // 호출마다 결과를 받도록 mutateAsync를 쓴다.
  function handleReplace(photoId: string, file: File) {
    const photo = photos.find((item) => item.id === photoId);
    if (!photo) return;

    clearSaveNotice();
    showAutosaveIntroOnce();
    setReplacingPhotoIds((prev) => new Set(prev).add(photoId));
    replace
      .mutateAsync({ photoId, file, ratio: ratioByName.get(photo.name)! })
      .then((result) => markBlurry([photoId], result.isBlurryWarning))
      .catch((error: unknown) => {
        setHasReplaceFailed(true);
        setMessage(
          error instanceof Error ? error.message : "사진 교체에 실패했습니다.",
        );
      })
      .finally(() =>
        setReplacingPhotoIds((prev) => {
          const next = new Set(prev);
          next.delete(photoId);
          return next;
        }),
      );
  }

  function handleSwap(from: string, to: string) {
    clearSaveNotice();
    showAutosaveIntroOnce();
    swap.mutate({ from, to });
  }

  function handleCropChange(photoId: string, crop: PhotoCrop) {
    clearSaveNotice();
    showAutosaveIntroOnce();
    updateCrop.mutate(
      { photoId, crop },
      {
        onError: (error) =>
          setMessage(
            error instanceof Error
              ? error.message
              : "위치 저장에 실패했습니다.",
          ),
      },
    );
  }

  // 업로드·교체·순서 변경 중 가장 최근 요청의 결과를 보여준다.
  // 일부 사진만 실패한 업로드도 저장 완료로 보이면 안 되므로 실패로 본다.
  function getPhotoSaveStatus(): DraftTextSaveStatus {
    if (isPhotoSaving) return "saving";
    // 여러 장을 교체하면 mutation에는 마지막 요청의 결과만 남으므로, 앞선 실패를 따로 확인한다.
    if (hasReplaceFailed) return "error";

    const mutations = [upload, replace, swap, updateCrop];
    const latest = mutations.reduce((a, b) =>
      b.submittedAt > a.submittedAt ? b : a,
    );
    if (latest.isError) return "error";
    if (latest === upload && upload.data?.failedLabels.length) return "error";
    if (latest.isSuccess) return "saved";

    return "idle";
  }

  return {
    message,
    showMessage: setMessage,
    saveStatus: getPhotoSaveStatus(),
    isUploading: upload.isPending,
    replacingPhotoIds,
    uploadingLabels,
    failedLabels,
    blurryPhotoIds,
    handleUpload,
    handleReplace,
    handleSwap,
    handleCropChange,
  };
}
