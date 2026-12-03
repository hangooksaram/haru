"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { Eye, Info } from "lucide-react";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Input } from "@/components/ui/input";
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
import { useDraftTexts } from "@/features/draft/hooks/useDraftTexts";
import { useRequireBasicInfo } from "@/features/draft/hooks/useRequireBasicInfo";
import { countNonBlankChars } from "@/features/draft/lib/countNonBlankChars";
import { elementKey } from "@/features/draft/lib/elementKey";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { cn } from "@/lib/utils";

type Props = {
  templateId: string;
  prevHref: string;
};

// 입력 폼에 미리보기가 보여주는 요소를 표시한다.
function PreviewingBadge() {
  return (
    <span className="bg-foreground text-background flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-sm font-medium">
      <Eye className="size-3.5" />
      미리보기 중
    </span>
  );
}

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

  if (isLoading) {
    return (
      <DraftEditorBody className="gap-4">
        <Skeleton className="h-4 w-24" />
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-9 rounded-md" />
        ))}
      </DraftEditorBody>
    );
  }

  const subtitleElements = elements.filter(
    (element) => element.type === "자막",
  );

  async function handlePrimaryClick() {
    if (await saveBeforeNext("payment")) {
      router.push(`/draft/${templateId}/payment`);
    }
  }

  const filledCount = subtitleElements.filter(
    (element) => trimBlankText(getValue(element)) !== "",
  ).length;
  const segments = elements.map((element) => ({
    name: elementKey(element),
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
          progress={{ filled: filledCount, total: subtitleElements.length }}
        />
        <p className="bg-muted text-foreground mt-3 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium">
          <Info className="text-primary size-4 shrink-0" />
          입력하지 않은 자막은 기본 문구가 적용됩니다
        </p>

        <section className="mt-8 flex flex-col gap-4">
          {subtitleElements.map((element, index) => {
            const countId = `${fieldIdPrefix}-${index}-count`;

            return (
              <div
                key={elementKey(element)}
                className="flex items-center gap-3"
              >
                <div className="relative flex-1">
                  <Input
                    className={cn(
                      "h-9",
                      element.maxLength !== undefined && "pr-16",
                    )}
                    aria-describedby={
                      element.maxLength !== undefined ? countId : undefined
                    }
                    value={getValue(element)}
                    placeholder={element.text}
                    onChange={(event) =>
                      changeValue(
                        elementKey(element),
                        event.target.value,
                        (event.nativeEvent as InputEvent).isComposing,
                      )
                    }
                    onCompositionEnd={(event) =>
                      changeValue(
                        elementKey(element),
                        event.currentTarget.value,
                      )
                    }
                    onFocus={() => selectElement(elementKey(element))}
                  />
                  {element.maxLength !== undefined && (
                    <span
                      id={countId}
                      className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-normal tabular-nums"
                    >
                      {countNonBlankChars(getValue(element))}/
                      {element.maxLength}
                    </span>
                  )}
                </div>
                {elementKey(element) === activeElementName && (
                  <PreviewingBadge />
                )}
              </div>
            );
          })}
        </section>
      </DraftEditorBody>

      <DraftPreviewBinding segments={segments} texts={previewTexts} />
    </>
  );
}
