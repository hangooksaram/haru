"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDraftId } from "@/features/draft/components/DraftIdProvider";
import { DraftPhotoGrid } from "@/features/draft/components/DraftPhotoGrid";
import { DraftSaveStatus } from "@/features/draft/components/DraftSaveStatus";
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
import { useUploadDraftPhotos } from "@/features/draft/hooks/useUploadDraftPhotos";
import { assignLabelDropSlots } from "@/features/draft/lib/assignLabelDropSlots";
import { groupPhotoLabels } from "@/features/draft/lib/groupPhotoLabels";
import { showAutosaveIntroOnce } from "@/features/draft/lib/showAutosaveIntroOnce";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { useTemplatePhotoElements } from "@/features/template/hooks/useTemplatePhotoElements";
import { useBeforeUnloadWarning } from "@/hooks/useBeforeUnloadWarning";

import type { DraftPhotoGroup } from "@/features/draft/components/DraftPhotoGrid";
import type { DraftPhotoSlotStatus } from "@/features/draft/components/DraftPhotoItem";
import type { DraftTextSaveStatus } from "@/features/draft/hooks/useDraftTexts";
import type { PhotoDropAssignment } from "@/features/draft/lib/assignLabelDropSlots";

type Props = {
  templateId: string;
  prevHref: string;
  nextHref: string;
  returnToPayment?: boolean;
};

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

  console.log(labels);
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
    notes: string[];
  } | null>(null);
  const [uploadingLabels, setUploadingLabels] = useState<Set<string>>(
    new Set(),
  );
  const [failedLabels, setFailedLabels] = useState<Set<string>>(new Set());
  // 저화질 경고는 서버에 저장하지 않으므로 이번 방문에서 올린 사진에만 표시한다.
  const [blurryLabels, setBlurryLabels] = useState<Set<string>>(new Set());
  const pendingUploadLabelsRef = useRef<string[]>([]);
  const [isDraggingFileOverWindow, setIsDraggingFileOverWindow] =
    useState(false);
  const windowDragCounterRef = useRef(0);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const upload = useUploadDraftPhotos(draftId ?? "");
  const replace = useReplaceDraftPhoto(draftId ?? "");
  const swap = useSwapDraftPhotos(draftId ?? "");
  const isPhotoSaving = [upload, replace, swap].some(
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
  }, [firstSlotName, isOwnElementSelected]);

  // 화면 전체에 파일을 놓으면 빈 라벨부터 순서대로 채운다. 드래그 중에만 안내를 보여준다.
  useEffect(() => {
    function hasFiles(event: globalThis.DragEvent) {
      return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    function handleWindowDragEnter(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      windowDragCounterRef.current += 1;
      setIsDraggingFileOverWindow(true);
    }

    function handleWindowDragOver(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
    }

    function handleWindowDragLeave(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      windowDragCounterRef.current = Math.max(
        0,
        windowDragCounterRef.current - 1,
      );
      if (windowDragCounterRef.current === 0)
        setIsDraggingFileOverWindow(false);
    }

    function handleWindowDrop(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      windowDragCounterRef.current = 0;
      setIsDraggingFileOverWindow(false);
      // 슬롯·라벨 카드가 이미 처리한 드롭이면 다시 올리지 않는다.
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (!draftId) return;

      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) handleUpload(undefined, files);
    }

    window.addEventListener("dragenter", handleWindowDragEnter);
    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("dragleave", handleWindowDragLeave);
    window.addEventListener("drop", handleWindowDrop);

    return () => {
      window.removeEventListener("dragenter", handleWindowDragEnter);
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("dragleave", handleWindowDragLeave);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, [draftId]);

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

  function markBlurry(labelsToMark: string[], isBlurry: boolean) {
    setBlurryLabels((prev) => {
      const next = new Set(prev);
      labelsToMark.forEach((name) =>
        isBlurry ? next.add(name) : next.delete(name),
      );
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

  function handleUpload(
    label: string | undefined,
    files: File[],
    extraNotes: string[] = [],
  ) {
    setMessage(null);
    showAutosaveIntroOnce();
    pendingUploadLabelsRef.current = [];
    upload.mutate(
      {
        label,
        files,
        onLabelsAssigned: (assigned) => {
          pendingUploadLabelsRef.current = assigned;
          setUploadingLabels((prev) => new Set([...prev, ...assigned]));
          setFailedLabels((prev) => {
            const next = new Set(prev);
            assigned.forEach((name) => next.delete(name));
            return next;
          });
        },
      },
      {
        onSuccess: (result) => {
          clearPendingLabels(pendingUploadLabelsRef.current);
          setFailedLabels((prev) => new Set([...prev, ...result.failedLabels]));
          markBlurry(
            result.added.map((photo) => photo.name),
            false,
          );
          markBlurry(result.blurryLabels, true);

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
          setFailedLabels(
            (prev) => new Set([...prev, ...pendingUploadLabelsRef.current]),
          );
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
    setMessage(null);
    showAutosaveIntroOnce();
    setReplacingPhotoIds((prev) => new Set(prev).add(photoId));
    replace
      .mutateAsync({ photoId, file })
      .then((result) => markBlurry([result.name], result.isBlurryWarning))
      .catch((error: unknown) => {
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

  // 정책: 드롭으로 기존 사진이 교체되면 반영 전에 확인받는다.
  function requestDrop(assignments: PhotoDropAssignment[], notes: string[]) {
    if (assignments.some((item) => item.replacePhotoId !== null)) {
      setPendingDrop({ assignments, notes });
      return;
    }
    applyDrop(assignments, notes);
  }

  // 정책: 슬롯에 놓으면 1장만 반영한다. 여러 장은 라벨 영역에 놓을 때만 받는다.
  function handleSlotDrop(slotName: string, files: File[]) {
    const slot = groups
      .flatMap((group) => group.slots)
      .find((item) => item.name === slotName);
    if (!slot) return;

    requestDrop(
      [{ slotName, replacePhotoId: slot.photo?.id ?? null, file: files[0] }],
      files.length > 1
        ? ["슬롯에는 1장만 올릴 수 있어요. 여러 장은 라벨 영역에 놓아 주세요."]
        : [],
    );
  }

  function handleLabelDrop(label: string, files: File[]) {
    const group = groups.find((item) => item.label === label);
    if (!group) return;

    const { assignments, rejectedCount } = assignLabelDropSlots(
      group.slots,
      files,
    );
    requestDrop(
      assignments,
      rejectedCount > 0
        ? [`${rejectedCount}장은 남은 자리가 없어 올리지 못했습니다.`]
        : [],
    );
  }

  function handleSwap(from: string, to: string) {
    setMessage(null);
    showAutosaveIntroOnce();
    setBlurryLabels((prev) => {
      const next = new Set(prev);
      next.delete(from);
      next.delete(to);
      if (prev.has(from)) next.add(to);
      if (prev.has(to)) next.add(from);
      return next;
    });
    swap.mutate({ from, to });
  }

  // 업로드·교체·순서 변경 중 가장 최근 요청의 결과를 보여준다.
  // 일부 사진만 실패한 업로드도 저장 완료로 보이면 안 되므로 실패로 본다.
  function getPhotoSaveStatus(): DraftTextSaveStatus {
    if (isPhotoSaving) return "saving";

    const mutations = [upload, replace, swap];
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
  const labelGroups = groupPhotoLabels(labels);
  const groups: DraftPhotoGroup[] = labelGroups.map((group) => ({
    label: group.label,
    slots: group.slotNames.map((name) => {
      const status: DraftPhotoSlotStatus = uploadingLabels.has(name)
        ? "uploading"
        : failedLabels.has(name)
          ? "failed"
          : "empty";

      return {
        name,
        photo: photoByLabel.get(name) ?? null,
        status,
        isBlurry: blurryLabels.has(name),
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
                variant={photoCount === 0 ? "default" : "outline"}
                size="sm"
                className="h-7 text-base"
                disabled={upload.isPending}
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
        <div className="mt-4 flex flex-col gap-4">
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
            replacingPhotoIds={replacingPhotoIds}
            uploadDisabled={upload.isPending}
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
        onConfirm={() => {
          if (pendingDrop)
            applyDrop(pendingDrop.assignments, pendingDrop.notes);
          setPendingDrop(null);
        }}
        onCancel={() => setPendingDrop(null)}
      />

      {isDraggingFileOverWindow && (
        <div className="bg-primary/10 pointer-events-none fixed inset-0 z-50 hidden items-center justify-center md:flex">
          <p className="bg-background rounded-lg px-6 py-4 text-xl font-medium shadow-lg">
            화면에 놓아서 한꺼번에 업로드
          </p>
        </div>
      )}
    </>
  );
}
