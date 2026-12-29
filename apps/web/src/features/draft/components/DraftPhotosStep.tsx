"use client";

import { useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDraftId } from "@/features/draft/components/DraftIdProvider";
import { DraftPhotoGrid } from "@/features/draft/components/DraftPhotoGrid";
import { DraftSaveStatus } from "@/features/draft/components/DraftSaveStatus";
import { PhotoCropDialog } from "@/features/draft/components/PhotoCropDialog";
import { PhotoReplaceConfirmDialog } from "@/features/draft/components/PhotoReplaceConfirmDialog";
import {
  DraftEditorBody,
  DraftEditorHeader,
} from "@/features/draft/components/DraftEditorShell";
import {
  DraftPreviewBinding,
  useDraftPreviewContext,
} from "@/features/draft/components/DraftPreviewProvider";
import { useDraft } from "@/features/draft/hooks/useDraft";
import { useRequireBasicInfo } from "@/features/draft/hooks/useRequireBasicInfo";
import { useReplaceDraftPhoto } from "@/features/draft/hooks/useReplaceDraftPhoto";
import { useSwapDraftPhotos } from "@/features/draft/hooks/useSwapDraftPhotos";
import { useUpdateDraftLastStep } from "@/features/draft/hooks/useUpdateDraftLastStep";
import { useUpdateDraftPhotoCrop } from "@/features/draft/hooks/useUpdateDraftPhotoCrop";
import { useUploadDraftPhotos } from "@/features/draft/hooks/useUploadDraftPhotos";
import { assignLabelDropSlots } from "@/features/draft/lib/assignLabelDropSlots";
import { groupPhotoLabels } from "@/features/draft/lib/groupPhotoLabels";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
import { resolveEmptyPhotoLabels } from "@/features/draft/lib/resolveEmptyPhotoLabels";
import { showAutosaveIntroOnce } from "@/features/draft/lib/showAutosaveIntroOnce";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { useTemplatePhotoElements } from "@/features/template/hooks/useTemplatePhotoElements";
import { useBeforeUnloadWarning } from "@/hooks/useBeforeUnloadWarning";
import { cn } from "@/lib/utils";

import type { DraftPhotoGroup } from "@/features/draft/components/DraftPhotoGrid";
import type { DraftPhotoSlotStatus } from "@/features/draft/components/DraftPhotoItem";
import type { DraftTextSaveStatus } from "@/features/draft/hooks/useDraftTexts";
import type { PhotoDropAssignment } from "@/features/draft/lib/assignLabelDropSlots";
import type { PhotoLabelGroup } from "@/features/draft/lib/groupPhotoLabels";
import type { PhotoCrop } from "@/features/draft/types";

type Props = {
  templateId: string;
  prevHref: string;
  nextHref: string;
  returnToPayment?: boolean;
};

const DRAG_IDLE_HIDE_MS = 600;

type DropNotice = { rejectedCount: number; isSlotOverflow: boolean };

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

// 슬롯 아래 캡션과 같은 규칙으로 "라벨 · 번호"를 만든다. 슬롯이 1개인 라벨은 라벨 이름만 쓴다.
function getSlotCaption(group: PhotoLabelGroup, slotName: string): string {
  const label = removeHyphens(group.label);
  if (group.slotNames.length === 1) return label;

  return `${label} · ${removeHyphens(slotName.slice(group.label.length + 1))}`;
}

export function DraftPhotosStep({
  templateId,
  prevHref,
  nextHref,
  returnToPayment,
}: Props) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);
  const { draftId } = useDraftId();
  const { data: draft, isLoading: isDraftLoading } = useDraft(draftId ?? null);
  const { mutate: updateLastStep } = useUpdateDraftLastStep();
  const { data: template } = useTemplate(templateId);
  const { data: photoElements, isLoading: isLabelsLoading } =
    useTemplatePhotoElements(templateId);
  const labels = photoElements?.map((element) => element.name);
  const ratioByName = new Map(
    photoElements?.map((element) => [element.name, element.ratio]),
  );
  const [cropPhotoId, setCropPhotoId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [highlightSlotName, setHighlightSlotName] = useState<string | null>(
    null,
  );
  const [highlightToken, setHighlightToken] = useState(0);
  const [replacingPhotoIds, setReplacingPhotoIds] = useState<Set<string>>(
    new Set(),
  );
  const [pendingDrop, setPendingDrop] = useState<{
    assignments: PhotoDropAssignment[];
    notice: DropNotice;
  } | null>(null);
  const [uploadingLabels, setUploadingLabels] = useState<Set<string>>(
    new Set(),
  );
  const [failedLabels, setFailedLabels] = useState<Set<string>>(new Set());
  // 저화질 경고는 서버에 저장하지 않으므로 이번 방문에서 올린 사진에만 표시한다.
  // 순서를 바꾸거나 바꾸기에 실패해 되돌아와도 사진을 따라가도록 슬롯이 아니라 사진 id로 기억한다.
  const [blurryPhotoIds, setBlurryPhotoIds] = useState<Set<string>>(new Set());
  const [hasReplaceFailed, setHasReplaceFailed] = useState(false);
  const pendingUploadLabelsRef = useRef<string[]>([]);
  const [isDraggingFileOverWindow, setIsDraggingFileOverWindow] =
    useState(false);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const upload = useUploadDraftPhotos(draftId ?? "");
  const replace = useReplaceDraftPhoto(draftId ?? "");
  const swap = useSwapDraftPhotos(draftId ?? "");
  const updateCrop = useUpdateDraftPhotoCrop(draftId ?? "");
  const isPhotoSaving = [upload, replace, swap, updateCrop].some(
    (mutation) => mutation.isPending,
  );

  useBeforeUnloadWarning(isPhotoSaving);

  const { activeElementName, selectElement } = useDraftPreviewContext();

  useRequireBasicInfo(templateId);

  // 정책: 이 단계의 요소가 선택돼 있지 않으면 첫 슬롯을 자동으로 선택한다.
  const firstSlotName = labels
    ? groupPhotoLabels(labels)[0]?.slotNames[0]
    : undefined;
  const isOwnElementSelected =
    activeElementName !== null && !!labels?.includes(activeElementName);

  useEffect(() => {
    if (firstSlotName && !isOwnElementSelected) selectElement(firstSlotName);
  }, [firstSlotName, isOwnElementSelected, selectElement]);

  // 정책: 슬롯과 라벨 영역 밖에 놓으면 아무것도 반영하지 않는다. 브라우저가 이미지를 새 탭에서 열지 않도록 기본 동작만 막는다.
  // 파일을 끄는 동안에는 배경을 어둡게 해 놓을 수 있는 곳이 드러나게 한다.
  // 끄는 도중 커서 아래 요소가 바뀌면 dragleave가 오지 않아 enter/leave 수를 셀 수 없으므로,
  // 창 밖으로 나가거나 dragover가 끊기면(ESC 취소 등) 오버레이를 끈다.
  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    function hasFiles(event: globalThis.DragEvent) {
      return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    function hideOverlay() {
      clearTimeout(hideTimer);
      setIsDraggingFileOverWindow(false);
    }

    function handleWindowDragEnter(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      setIsDraggingFileOverWindow(true);
    }

    // 브라우저는 끄는 동안 dragover를 최대 약 550ms 간격으로 보내므로, 그보다 길게 끊기면 드래그가 끝난 것으로 본다.
    function handleWindowDragOver(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsDraggingFileOverWindow(true);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideOverlay, DRAG_IDLE_HIDE_MS);
    }

    // 창 밖으로 나가면 들어갈 요소가 없어 relatedTarget이 null이다.
    function handleWindowDragLeave(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      if (event.relatedTarget === null) hideOverlay();
    }

    function handleWindowDrop(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      hideOverlay();
      event.preventDefault();
    }

    window.addEventListener("dragenter", handleWindowDragEnter);
    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("dragleave", handleWindowDragLeave);
    window.addEventListener("drop", handleWindowDrop);

    return () => {
      clearTimeout(hideTimer);
      window.removeEventListener("dragenter", handleWindowDragEnter);
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("dragleave", handleWindowDragLeave);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, []);

  if (!draftId || isDraftLoading || isLabelsLoading || !draft || !labels) {
    return (
      <DraftEditorBody>
        <Skeleton className="h-7 w-32" />
        <Skeleton className="mt-1 h-5 w-56" />
        <div className="mt-7 flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      </DraftEditorBody>
    );
  }

  const photoCount = draft.photos.length;
  const labelCount = labels.length;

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
      labels!,
      draft!.photos.map((photo) => photo.name),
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
    const photo = draft?.photos.find((item) => item.id === photoId);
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

  // 빈 슬롯은 그 라벨의 빈 슬롯 수만큼만 보내므로, 첫 빈 슬롯을 지정해 한 번에 올리면 그 라벨 안에만 채워진다.
  function applyDrop(assignments: PhotoDropAssignment[], notes: string[]) {
    const uploads = assignments.filter((item) => item.replacePhotoId === null);

    assignments.forEach((item) => {
      if (item.replacePhotoId) handleReplace(item.replacePhotoId, item.file);
    });
    if (uploads.length > 0) {
      handleUpload(
        uploads[0].slotName,
        uploads.map((item) => item.file),
        notes,
      );
      return;
    }
    if (notes.length > 0) setMessage(notes.join(" "));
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

  function handleLabelDrop(label: string, files: File[]) {
    const group = groups.find((item) => item.label === label);
    if (!group) return;

    const { assignments, rejectedCount } = assignLabelDropSlots(
      group.slots,
      files,
    );
    requestDrop(assignments, { rejectedCount, isSlotOverflow: false });
  }

  function handleSwap(from: string, to: string) {
    clearSaveNotice();
    showAutosaveIntroOnce();
    swap.mutate({ from, to });
  }

  function handleCropConfirm(crop: PhotoCrop) {
    if (!cropPhotoId) return;

    clearSaveNotice();
    showAutosaveIntroOnce();
    updateCrop.mutate(
      { photoId: cropPhotoId, crop },
      {
        onError: (error) =>
          setMessage(
            error instanceof Error
              ? error.message
              : "위치 저장에 실패했습니다.",
          ),
      },
    );
    setCropPhotoId(null);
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

  function validatePhotoCount(): boolean {
    if (photoCount < labelCount) {
      toast.error("사진을 모두 업로드해 주세요.");

      const firstEmpty = segments.find((segment) => !segment.filled)?.name;
      if (firstEmpty) {
        // 접힌 카드 안의 슬롯이면 보이지 않으므로 먼저 선택해 카드를 펼친다.
        selectElement(firstEmpty);
        setHighlightSlotName(firstEmpty);
        setHighlightToken((token) => token + 1);
      }

      return false;
    }

    return true;
  }

  function handlePrimaryClick() {
    if (!validatePhotoCount()) return;

    // 사진은 올릴 때마다 저장돼 다음 버튼에 저장 요청이 없으므로 last_step만 따로 저장한다.
    // 정책: 저장에 실패해도 단계 이동은 막지 않는다.
    if (draftId) {
      updateLastStep({
        draftId,
        lastStep: returnToPayment ? "payment" : "subtitle",
      });
    }
    setIsNavigating(true);
    router.push(returnToPayment ? `/draft/${templateId}/payment` : nextHref);
  }

  const photoByLabel = new Map(
    draft.photos.map((photo) => [photo.name, photo]),
  );
  // 조정 중에 사진이 교체·삭제되면 창을 닫는다.
  const cropPhoto =
    draft.photos.find((photo) => photo.id === cropPhotoId) ?? null;
  const labelGroups = groupPhotoLabels(labels);
  const cropLabelGroup = cropPhoto
    ? labelGroups.find((group) => group.slotNames.includes(cropPhoto.name))
    : undefined;
  const groups: DraftPhotoGroup[] = labelGroups.map((group) => ({
    label: group.label,
    slots: group.slotNames.map((name) => {
      const photo = photoByLabel.get(name) ?? null;
      const status: DraftPhotoSlotStatus = uploadingLabels.has(name)
        ? "uploading"
        : failedLabels.has(name)
          ? "failed"
          : "empty";

      return {
        name,
        photo,
        status,
        isBlurry: photo !== null && blurryPhotoIds.has(photo.id),
      };
    }),
  }));
  const segments = groups.flatMap((group) =>
    group.slots.map((slot) => ({
      name: slot.name,
      filled: slot.photo !== null,
    })),
  );

  return (
    <>
      <DraftEditorHeader>
        <DraftStepBar
          current={1}
          templateId={templateId}
          templateName={template?.name ?? ""}
          lastStep={draft?.lastStep}
          prevHref={prevHref}
          primaryLabel={returnToPayment ? "결제로 돌아가기" : "다음: 자막 입력"}
          primaryVariant={returnToPayment ? "brand" : "default"}
          onPrimaryClick={handlePrimaryClick}
          primaryPending={isNavigating}
          saveStatus={<DraftSaveStatus status={getPhotoSaveStatus()} />}
        />
      </DraftEditorHeader>

      <DraftEditorBody>
        <DraftStepTitle
          sticky
          title="사진"
          description="영상에 담을 사진을 올려 주세요"
          progress={{ filled: photoCount, total: labelCount }}
          action={
            <>
              <Button
                type="button"
                variant={photoCount === 0 ? "secondary" : "outline"}
                size="sm"
                className="h-7 text-base"
                disabled={upload.isPending || photoCount >= labelCount}
                onClick={() => batchFileInputRef.current?.click()}
              >
                한꺼번에 올리기
              </Button>
              <input
                ref={batchFileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  if (files.length > 0) handleUpload(undefined, files);
                  event.target.value = "";
                }}
              />
            </>
          }
        />
        <div
          className={cn(
            "mt-4 flex flex-col gap-4",
            isDraggingFileOverWindow && "relative z-61",
          )}
        >
          {message && (
            <p className="text-warning-deep text-base font-medium">{message}</p>
          )}
          <DraftPhotoGrid
            groups={groups}
            activeElementName={activeElementName}
            onSwap={handleSwap}
            onUpload={handleUpload}
            onReplace={handleReplace}
            onSlotDrop={handleSlotDrop}
            onLabelDrop={handleLabelDrop}
            onSelect={selectElement}
            onAdjustCrop={setCropPhotoId}
            replacingPhotoIds={replacingPhotoIds}
            uploadDisabled={upload.isPending}
            isDraggingFile={isDraggingFileOverWindow}
            highlightSlotName={highlightSlotName}
            highlightToken={highlightToken}
          />
        </div>
      </DraftEditorBody>

      <DraftPreviewBinding segments={segments} />

      <PhotoReplaceConfirmDialog
        replaceCount={
          pendingDrop
            ? pendingDrop.assignments.filter(
                (item) => item.replacePhotoId !== null,
              ).length
            : null
        }
        notes={pendingDrop ? getDropNotes(pendingDrop.notice, "dialog") : []}
        onConfirm={() => {
          if (pendingDrop) applyDrop(pendingDrop.assignments, []);
          setPendingDrop(null);
        }}
        onCancel={() => setPendingDrop(null)}
      />

      <PhotoCropDialog
        photo={cropPhoto}
        ratio={cropPhoto ? ratioByName.get(cropPhoto.name)! : 1}
        slotCaption={
          cropPhoto && cropLabelGroup
            ? getSlotCaption(cropLabelGroup, cropPhoto.name)
            : ""
        }
        onConfirm={handleCropConfirm}
        onCancel={() => setCropPhotoId(null)}
      />

      {/* 사이트 헤더(z-50)까지 덮고, 사진 목록(z-61)만 이 위로 올라온다. */}
      {isDraggingFileOverWindow && (
        <div className="pointer-events-none fixed inset-0 z-60 hidden bg-black/50 md:block" />
      )}
    </>
  );
}
