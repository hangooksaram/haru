"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import {
  DraftEditorBody,
  DraftEditorHeader,
} from "@/features/draft/components/DraftEditorShell";
import { DraftDatePicker } from "@/features/draft/components/DraftDatePicker";
import { DraftPreviewBinding } from "@/features/draft/components/DraftPreviewProvider";
import { DraftSaveStatus } from "@/features/draft/components/DraftSaveStatus";
import { DraftStepSkeleton } from "@/features/draft/components/DraftStepSkeleton";
import { DraftTextInput } from "@/features/draft/components/DraftTextInput";
import { useDraftTexts } from "@/features/draft/hooks/useDraftTexts";
import { useCreateDraftOnEntry } from "@/features/draft/hooks/useCreateDraftOnEntry";
import { trimBlankText } from "@/features/draft/lib/trimBlankText";
import { useTemplate } from "@/features/template/hooks/useTemplate";

import type { DraftPreviewSegment } from "@/features/draft/components/DraftPreviewPanel";
import type { TemplateTextElement } from "@/features/template/types";

// 기본정보 스텝은 미리보기를 보여주지 않으므로 요소 목록을 넘기지 않는다.
const EMPTY_SEGMENTS: DraftPreviewSegment[] = [];

type Props = {
  templateId: string;
  nextHref: string;
  returnToPayment?: boolean;
};

export function DraftBasicInfoStep({
  templateId,
  nextHref,
  returnToPayment,
}: Props) {
  const router = useRouter();
  const { data: template } = useTemplate(templateId);
  useCreateDraftOnEntry(templateId);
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
  const fieldNodesRef = useRef(new Map<string, HTMLElement>());
  const fieldIdPrefix = useId();
  // 처음 들어왔을 때부터 빈 칸마다 에러를 띄우지 않도록, 건드리고 벗어난 칸이나 다음을 누른 뒤에만 보여준다.
  const [touchedKeys, setTouchedKeys] = useState<Set<string>>(new Set());
  const [hasTriedNext, setHasTriedNext] = useState(false);

  if (isLoading) return <DraftStepSkeleton />;

  const basicInfoElements = elements.filter(
    (element) => element.kind !== "caption",
  );

  function isEmpty(element: TemplateTextElement): boolean {
    return trimBlankText(getValue(element)) === "";
  }

  function setFieldNode(
    element: TemplateTextElement,
    node: HTMLElement | null,
  ) {
    if (node) fieldNodesRef.current.set(element.id, node);
    else fieldNodesRef.current.delete(element.id);
  }

  function markTouched(element: TemplateTextElement) {
    setTouchedKeys((prev) => new Set(prev).add(element.id));
  }

  async function handlePrimaryClick() {
    const firstEmpty = basicInfoElements.find(isEmpty);

    if (firstEmpty) {
      setHasTriedNext(true);
      toast.error("기본정보를 모두 입력해 주세요.");

      const node = fieldNodesRef.current.get(firstEmpty.id);
      node?.scrollIntoView?.({ behavior: "smooth", block: "center" });

      return;
    }

    if (!(await saveBeforeNext(returnToPayment ? "payment" : "photos"))) {
      return;
    }

    router.push(returnToPayment ? `/draft/${templateId}/payment` : nextHref);
  }

  const missingCount = basicInfoElements.filter(isEmpty).length;

  return (
    <>
      <DraftEditorHeader>
        <DraftStepBar
          current={0}
          templateId={templateId}
          templateName={template?.name ?? ""}
          lastStep={lastStep}
          primaryLabel={
            returnToPayment ? "결제로 돌아가기" : "다음: 사진·클립 올리기"
          }
          primaryVariant={returnToPayment ? "brand" : "default"}
          onPrimaryClick={handlePrimaryClick}
          primaryPending={isSubmitting}
          remainingText={
            missingCount > 0 ? `기본정보 ${missingCount}개 남음` : undefined
          }
          saveStatus={
            <DraftSaveStatus status={saveStatus} onRetry={retrySave} />
          }
        />
      </DraftEditorHeader>

      <DraftEditorBody className="max-w-xl">
        <DraftStepTitle
          sticky
          title="기본정보"
          description="영상에 들어갈 정보를 입력해 주세요"
          notice={
            <span>
              영상 제작에 꼭 필요한 정보라 <strong>모두 입력</strong>해야 해요
            </span>
          }
          progress={{
            filled: basicInfoElements.length - missingCount,
            total: basicInfoElements.length,
          }}
        />
        <section className="mt-4 flex flex-col gap-4">
          {basicInfoElements.map((element, index) => {
            const hasError =
              isEmpty(element) && (hasTriedNext || touchedKeys.has(element.id));
            const inputId = `${fieldIdPrefix}-${index}`;
            const errorId = `${inputId}-error`;

            return (
              <div key={element.id} className="flex flex-col gap-1.5">
                {/* 에러 문구를 라벨 줄에 두어, 나타나거나 사라져도 아래 칸이 밀리지 않게 한다. */}
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={inputId} className="text-base font-medium">
                    {element.label}
                  </label>
                  {hasError && (
                    <p
                      id={errorId}
                      className="text-destructive flex items-center gap-1 text-sm"
                    >
                      <CircleAlert className="size-3.5 shrink-0" aria-hidden />
                      필수 입력입니다.
                    </p>
                  )}
                </div>
                {element.kind === "date" ? (
                  <DraftDatePicker
                    id={inputId}
                    aria-describedby={hasError ? errorId : undefined}
                    ref={(node) => setFieldNode(element, node)}
                    aria-invalid={hasError}
                    value={getValue(element)}
                    onChange={(text) => changeValue(element.id, text)}
                    onClose={() => markTouched(element)}
                  />
                ) : (
                  <DraftTextInput
                    id={inputId}
                    aria-describedby={hasError ? errorId : undefined}
                    ref={(node) => setFieldNode(element, node)}
                    aria-invalid={hasError}
                    value={getValue(element)}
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
                    onBlur={() => markTouched(element)}
                  />
                )}
              </div>
            );
          })}
        </section>
      </DraftEditorBody>

      <DraftPreviewBinding segments={EMPTY_SEGMENTS} texts={previewTexts} />
    </>
  );
}
