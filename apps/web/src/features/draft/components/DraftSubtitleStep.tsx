"use client";

import { useEffect, useId } from "react";

import { useRouter } from "next/navigation";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DraftEditorBody,
  DraftEditorHeader,
} from "@/features/draft/components/DraftEditorShell";
import {
  DraftPreviewBinding,
  useDraftPreviewContext,
} from "@/features/draft/components/DraftPreviewProvider";
import { DraftSaveStatus } from "@/features/draft/components/DraftSaveStatus";
import { DraftTextInput } from "@/features/draft/components/DraftTextInput";
import { useDraftTexts } from "@/features/draft/hooks/useDraftTexts";
import { useRequireBasicInfo } from "@/features/draft/hooks/useRequireBasicInfo";
import { countChars } from "@/features/draft/lib/countChars";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { cn } from "@/lib/utils";

type Props = {
  templateId: string;
  prevHref: string;
};

export function DraftSubtitleStep({ templateId, prevHref }: Props) {
  useRequireBasicInfo(templateId);
  const router = useRouter();
  const fieldIdPrefix = useId();
  const { data: template } = useTemplate(templateId);
  const {
    isLoading,
    elements,
    previewTexts,
    isSubmitting,
    saveStatus,
    getValue,
    changeValue,
    retrySave,
    saveBeforeNext,
    lastStep,
  } = useDraftTexts(templateId);
  const { activeElementName, selectElement } = useDraftPreviewContext();

  const subtitleElements = elements.filter(
    (element) => element.kind === "caption",
  );

  // 정책: 이 단계의 요소가 선택돼 있지 않으면 첫 자막을 자동으로 선택한다.
  const firstSubtitleName = subtitleElements[0]?.id;
  const isOwnElementSelected = subtitleElements.some(
    (element) => element.id === activeElementName,
  );

  useEffect(() => {
    if (firstSubtitleName && !isOwnElementSelected) {
      selectElement(firstSubtitleName);
    }
  }, [firstSubtitleName, isOwnElementSelected, selectElement]);

  if (isLoading) {
    return (
      <DraftEditorBody>
        <Skeleton className="h-7 w-32" />
        <Skeleton className="mt-1 h-5 w-56" />
        <div className="mt-7 flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-9 rounded-md" />
          ))}
        </div>
      </DraftEditorBody>
    );
  }

  async function handlePrimaryClick() {
    if (await saveBeforeNext("payment")) {
      router.push(`/draft/${templateId}/payment`);
    }
  }

  const filledCount = subtitleElements.filter(
    (element) => trimBlankText(getValue(element)) !== "",
  ).length;
  const segments = elements.map((element) => ({
    name: element.id,
    label: element.label,
    filled: trimBlankText(getValue(element)) !== "",
  }));

  return (
    <>
      <DraftEditorHeader>
        <DraftStepBar
          current={2}
          templateId={templateId}
          templateName={template?.name ?? ""}
          lastStep={lastStep}
          prevHref={prevHref}
          primaryLabel="다음: 결제"
          primaryVariant="brand"
          onPrimaryClick={handlePrimaryClick}
          primaryPending={isSubmitting}
          saveStatus={
            <DraftSaveStatus status={saveStatus} onRetry={retrySave} />
          }
        />
      </DraftEditorHeader>

      <DraftEditorBody>
        <DraftStepTitle
          sticky
          title="자막"
          description="장면마다 보여줄 문구를 입력해 주세요"
          notice={
            <span>
              입력하지 않은 자막은 <strong>기본 문구가 적용</strong>됩니다
            </span>
          }
          progress={{ filled: filledCount, total: subtitleElements.length }}
        />

        <section className="mt-4 flex flex-col gap-4">
          {subtitleElements.map((element, index) => {
            const countId = `${fieldIdPrefix}-${index}-count`;
            const isSelected = element.id === activeElementName;

            // 정책: 선택한 입력칸은 검은 계열 테두리만 바꾸고 줄 높이는 그대로 둔다. 나머지 줄은 흐리게 보여준다.
            // (웹만, 모바일은 기존 UI 유지)
            return (
              <div
                key={element.id}
                data-selected={isSelected || undefined}
                className={cn(
                  "transition-opacity",
                  !isSelected && "md:opacity-55",
                )}
              >
                <div className="relative">
                  <DraftTextInput
                    selected={isSelected}
                    className="pr-16"
                    aria-label={element.label}
                    aria-describedby={countId}
                    value={getValue(element)}
                    placeholder={element.defaultValue}
                    onChange={(event) =>
                      changeValue(
                        element.id,
                        event.target.value,
                        (event.nativeEvent as InputEvent).isComposing,
                      )
                    }
                    onCompositionEnd={(event) =>
                      changeValue(element.id, event.currentTarget.value)
                    }
                    onFocus={() => selectElement(element.id)}
                  />
                  <span
                    id={countId}
                    className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-normal tabular-nums"
                  >
                    {countChars(getValue(element))}/{element.maxLength}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      </DraftEditorBody>

      <DraftPreviewBinding segments={segments} texts={previewTexts} />
    </>
  );
}
