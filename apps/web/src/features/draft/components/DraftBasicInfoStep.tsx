"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { CircleAlert, Info } from "lucide-react";
import { toast } from "sonner";

import { DraftStepBar } from "@/components/DraftStepBar";
import { DraftStepTitle } from "@/components/DraftStepTitle";
import { Input } from "@/components/ui/input";
import {
  DraftEditorBody,
  DraftEditorHeader,
} from "@/features/draft/components/DraftEditorShell";
import { DraftPreviewBinding } from "@/features/draft/components/DraftPreviewProvider";
import { DraftSaveStatus } from "@/features/draft/components/DraftSaveStatus";
import { DraftStepSkeleton } from "@/features/draft/components/DraftStepSkeleton";
import { useDraftTexts } from "@/features/draft/hooks/useDraftTexts";
import { useCreateDraftOnEntry } from "@/features/draft/hooks/useCreateDraftOnEntry";
import { elementKey } from "@/features/draft/lib/elementKey";
import { removeHyphens } from "@/features/draft/lib/removeHyphens";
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
    (element) => element.type === "기본정보",
  );

  function isEmpty(element: TemplateTextElement): boolean {
    return trimBlankText(getValue(element)) === "";
  }

  async function handlePrimaryClick() {
    const firstEmpty = basicInfoElements.find(isEmpty);

    if (firstEmpty) {
      setHasTriedNext(true);
      toast.error("기본정보를 모두 입력해 주세요.");

      const node = fieldNodesRef.current.get(elementKey(firstEmpty));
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
            returnToPayment ? "결제로 돌아가기" : "다음: 사진 올리기"
          }
          onPrimaryClick={handlePrimaryClick}
          primaryPending={isSubmitting}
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
          progress={{
            filled: basicInfoElements.length - missingCount,
            total: basicInfoElements.length,
          }}
        />
        <p className="bg-muted text-foreground mt-3 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium">
          <Info className="text-primary size-4 shrink-0" />
          영상 제작에 꼭 필요한 정보라 모두 입력해야 해요
        </p>
        <section className="mt-8 flex flex-col gap-4">
          {basicInfoElements.map((element, index) => {
            const hasError =
              isEmpty(element) &&
              (hasTriedNext || touchedKeys.has(elementKey(element)));
            const inputId = `${fieldIdPrefix}-${index}`;
            const errorId = `${inputId}-error`;

            return (
              <div key={elementKey(element)} className="flex flex-col gap-1.5">
                {/* 에러 문구를 라벨 줄에 두어, 나타나거나 사라져도 아래 칸이 밀리지 않게 한다. */}
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={inputId} className="text-base font-medium">
                    {removeHyphens(element.name)}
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
                <Input
                  id={inputId}
                  aria-describedby={hasError ? errorId : undefined}
                  ref={(node) => {
                    if (node)
                      fieldNodesRef.current.set(elementKey(element), node);
                    else fieldNodesRef.current.delete(elementKey(element));
                  }}
                  className="h-9"
                  aria-invalid={hasError}
                  value={getValue(element)}
                  placeholder={element.text}
                  onChange={(event) =>
                    changeValue(elementKey(element), event.target.value)
                  }
                  onBlur={() =>
                    setTouchedKeys((prev) =>
                      new Set(prev).add(elementKey(element)),
                    )
                  }
                />
              </div>
            );
          })}
        </section>
      </DraftEditorBody>

      <DraftPreviewBinding segments={EMPTY_SEGMENTS} texts={previewTexts} />
    </>
  );
}
