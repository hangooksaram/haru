"use client";

import { useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDraftId } from "@/features/draft/components/DraftIdProvider";
import { DraftClipCard } from "@/features/draft/components/DraftClipCard";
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
import { useClipTrimStatus } from "@/features/draft/hooks/useClipTrimStatus";
import { useDraft } from "@/features/draft/hooks/useDraft";
import { useDraftPhotoActions } from "@/features/draft/hooks/useDraftPhotoActions";
import { useDraftPhotoDrop } from "@/features/draft/hooks/useDraftPhotoDrop";
import { useIsDraftClipSaving } from "@/features/draft/hooks/useIsDraftClipSaving";
import { useRequireBasicInfo } from "@/features/draft/hooks/useRequireBasicInfo";
import { useUpdateDraftLastStep } from "@/features/draft/hooks/useUpdateDraftLastStep";
import { buildDraftPhotoGroups } from "@/features/draft/lib/buildDraftPhotoGroups";
import { getPhotoSlotCaption } from "@/features/draft/lib/getPhotoSlotCaption";
import { groupPhotoLabels } from "@/features/draft/lib/groupPhotoLabels";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { useTemplateClipElements } from "@/features/template/hooks/useTemplateClipElements";
import { useTemplatePhotoElements } from "@/features/template/hooks/useTemplatePhotoElements";
import { useWindowFileDrag } from "@/hooks/useWindowFileDrag";
import { cn } from "@/lib/utils";

import type { PhotoCrop } from "@/features/draft/types";

type Props = {
  templateId: string;
  prevHref: string;
  nextHref: string;
  returnToPayment?: boolean;
};

function getMissingMessage(
  missingPhotoCount: number,
  missingClipCount: number,
): string {
  if (missingClipCount === 0) return "사진을 모두 업로드해 주세요.";
  if (missingPhotoCount === 0) return "클립을 모두 업로드해 주세요.";

  return "사진과 클립을 모두 업로드해 주세요.";
}

function getRemainingText(
  missingPhotoCount: number,
  missingClipCount: number,
): string | undefined {
  const parts = [
    missingPhotoCount > 0 && `사진 ${missingPhotoCount}장`,
    missingClipCount > 0 && `클립 ${missingClipCount}개`,
  ].filter(Boolean);

  return parts.length > 0 ? `${parts.join(", ")} 남음` : undefined;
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
  const { data: clipElements } = useTemplateClipElements(templateId);
  const isClipSaving = useIsDraftClipSaving(draftId ?? "");
  const ratioByName = new Map(
    photoElements?.map((element) => [element.id, element.ratio]),
  );
  const [cropPhotoId, setCropPhotoId] = useState<string | null>(null);
  const [highlightSlotName, setHighlightSlotName] = useState<string | null>(
    null,
  );
  const [highlightToken, setHighlightToken] = useState(0);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const {
    message,
    showMessage,
    saveStatus,
    isUploading,
    replacingPhotoIds,
    uploadingLabels,
    failedLabels,
    blurryPhotoIds,
    handleUpload,
    handleReplace,
    handleSwap,
    handleCropChange,
  } = useDraftPhotoActions({
    draftId: draftId ?? "",
    photos: draft?.photos ?? [],
    photoElements: photoElements ?? [],
    ratioByName,
  });

  const labelGroups = groupPhotoLabels(photoElements ?? []);
  const groups = buildDraftPhotoGroups(labelGroups, draft?.photos ?? [], {
    uploadingLabels,
    failedLabels,
    blurryPhotoIds,
  });
  const {
    handleSlotDrop,
    handleLabelDrop,
    replaceCount,
    replaceNotes,
    confirmReplace,
    cancelReplace,
  } = useDraftPhotoDrop({
    groups,
    onUpload: handleUpload,
    onReplace: handleReplace,
    onNotice: showMessage,
  });

  const { activeElementName, selectElement } = useDraftPreviewContext();

  useRequireBasicInfo(templateId);
  useClipTrimStatus(draft);

  // 정책: 이 단계의 요소가 선택돼 있지 않으면 첫 슬롯을 자동으로 선택한다.
  const firstSlotName = labelGroups[0]?.slotNames[0] ?? clipElements?.[0]?.id;
  const isOwnElementSelected =
    activeElementName !== null &&
    (ratioByName.has(activeElementName) ||
      clipElements?.some(({ id }) => id === activeElementName) === true);

  useEffect(() => {
    if (firstSlotName && !isOwnElementSelected) selectElement(firstSlotName);
  }, [firstSlotName, isOwnElementSelected, selectElement]);

  // 정책: 슬롯과 라벨 영역 밖에 놓으면 아무것도 반영하지 않는다.
  // 파일을 끄는 동안에는 배경을 어둡게 해 놓을 수 있는 곳이 드러나게 한다.
  const isDraggingFileOverWindow = useWindowFileDrag();

  if (
    !draftId ||
    isDraftLoading ||
    isLabelsLoading ||
    !draft ||
    !photoElements ||
    !clipElements
  ) {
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
  const labelCount = photoElements.length;
  const clipByName = new Map(draft.clips.map((clip) => [clip.name, clip]));
  // 정책: 자르는 중인 자리는 채운 것으로 보고, 실패한 자리는 채우지 않은 것으로 본다.
  const clipSegments = clipElements.map(({ id, label }) => {
    const clip = clipByName.get(id);

    return {
      name: id,
      label,
      filled: clip !== undefined && clip.trimStatus !== "failed",
    };
  });
  const filledClipCount = clipSegments.filter(({ filled }) => filled).length;
  const missingPhotoCount = labelCount - photoCount;
  const missingClipCount = clipSegments.length - filledClipCount;

  function handleCropConfirm(crop: PhotoCrop) {
    if (!cropPhotoId) return;

    handleCropChange(cropPhotoId, crop);
    setCropPhotoId(null);
  }

  function validateRequiredMedia(): boolean {
    if (missingPhotoCount > 0 || missingClipCount > 0) {
      toast.error(getMissingMessage(missingPhotoCount, missingClipCount));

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
    if (!validateRequiredMedia()) return;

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

  // 조정 중에 사진이 교체·삭제되면 창을 닫는다.
  const cropPhoto =
    draft.photos.find((photo) => photo.id === cropPhotoId) ?? null;
  const cropLabelGroup = cropPhoto
    ? labelGroups.find((group) => group.slotNames.includes(cropPhoto.name))
    : undefined;
  const segments = [
    ...groups.flatMap((group) =>
      group.slots.map((slot) => ({
        name: slot.name,
        label: group.label,
        filled: slot.photo !== null,
      })),
    ),
    ...clipSegments,
  ];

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
          remainingText={getRemainingText(missingPhotoCount, missingClipCount)}
          saveStatus={
            <DraftSaveStatus status={isClipSaving ? "saving" : saveStatus} />
          }
        />
      </DraftEditorHeader>

      <DraftEditorBody>
        <DraftStepTitle
          sticky
          title="사진·클립"
          description={
            clipElements.length > 0
              ? "영상에 담을 사진과 짧은 영상을 올려 주세요"
              : "영상에 담을 사진을 올려 주세요"
          }
          progress={{
            filled: photoCount + filledClipCount,
            total: labelCount + clipElements.length,
          }}
          action={
            <>
              <Button
                type="button"
                variant={photoCount === 0 ? "secondary" : "outline"}
                size="sm"
                className="h-7 text-base"
                disabled={isUploading || photoCount >= labelCount}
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
            uploadDisabled={isUploading}
            isDraggingFile={isDraggingFileOverWindow}
            highlightSlotName={highlightSlotName}
            highlightToken={highlightToken}
          />
        </div>
        {clipElements.length > 0 && (
          <div className="mt-6 flex flex-col gap-4">
            {clipElements.map((element) => (
              <DraftClipCard
                key={element.id}
                draftId={draftId}
                element={element}
                clip={clipByName.get(element.id) ?? null}
                isSelected={activeElementName === element.id}
                onSelect={() => selectElement(element.id)}
                highlightToken={
                  highlightSlotName === element.id ? highlightToken : null
                }
              />
            ))}
          </div>
        )}
      </DraftEditorBody>

      <DraftPreviewBinding segments={segments} />

      <PhotoReplaceConfirmDialog
        replaceCount={replaceCount}
        notes={replaceNotes}
        onConfirm={confirmReplace}
        onCancel={cancelReplace}
      />

      <PhotoCropDialog
        photo={cropPhoto}
        ratio={cropPhoto ? ratioByName.get(cropPhoto.name)! : 1}
        slotCaption={
          cropPhoto && cropLabelGroup
            ? getPhotoSlotCaption(cropLabelGroup, cropPhoto.name)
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
