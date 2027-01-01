import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TemplateSwitcher } from "@/features/draft/components/TemplateSwitcher";
import { DRAFT_STEP_ORDER } from "@/features/draft/constants";
import { cn } from "@/lib/utils";

import type { DraftStep } from "@/features/draft/types";
import type { ReactNode } from "react";

const STEPS = ["기본정보", "사진·클립", "자막", "확인·결제"];

type Props = {
  current: 0 | 1 | 2 | 3;
  templateId: string;
  templateName: string;
  // 가장 멀리 진행한 단계. 스테퍼에서 이 단계까지 눌러 이동할 수 있다.
  lastStep?: DraftStep;
  prevHref?: string;
  primaryLabel?: string;
  onPrimaryClick?: () => void;
  primaryPending?: boolean;
  // 결제로 이어지는 버튼만 브랜드색을 쓴다.
  primaryVariant?: "default" | "brand";
  // 이 단계에서 아직 채우지 않은 필수 항목 수 (예: "사진 2장 남음")
  remainingText?: string;
  saveStatus?: ReactNode;
};

function getStepHref(index: number, templateId: string) {
  switch (index) {
    case 0:
      return `/draft/${templateId}/basic-info`;
    case 1:
      return `/draft/${templateId}/photos`;
    case 2:
      return `/draft/${templateId}/subtitle`;
    case 3:
      return `/draft/${templateId}/payment`;
    default:
      return null;
  }
}

export function DraftStepBar({
  current,
  templateId,
  templateName,
  lastStep,
  prevHref,
  primaryLabel,
  onPrimaryClick,
  primaryPending,
  primaryVariant = "default",
  remainingText,
  saveStatus,
}: Props) {
  const reachedIndex = Math.max(
    current,
    DRAFT_STEP_ORDER.indexOf(lastStep ?? "basic_info"),
  );

  return (
    <div className="bg-background sticky top-16 z-40 flex h-16 items-center gap-4 border-b lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <div className="flex min-w-0 items-center gap-2">
        <TemplateSwitcher templateId={templateId} templateName={templateName} />
        {saveStatus && <div className="hidden sm:block">{saveStatus}</div>}
      </div>

      <ol className="hidden items-center justify-center gap-2 lg:flex">
        {STEPS.map((label, index) => {
          const isCompleted = index < current;
          const isCurrent = index === current;
          const isLast = index === STEPS.length - 1;
          const isReached = index <= reachedIndex;
          const href =
            isReached && !isCurrent ? getStepHref(index, templateId) : null;

          return (
            <li
              key={label}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center"
            >
              {href ? (
                <Link
                  href={href}
                  className="group flex cursor-pointer items-center gap-1.5 rounded-md outline-none"
                >
                  <StepCircle
                    index={index}
                    isCompleted={isCompleted}
                    isCurrent={isCurrent}
                    isNavigable
                  />
                  <StepLabel
                    label={label}
                    isReached={isReached}
                    isCurrent={isCurrent}
                    isNavigable
                  />
                </Link>
              ) : (
                <div className="flex items-center gap-1.5">
                  <StepCircle
                    index={index}
                    isCompleted={isCompleted}
                    isCurrent={isCurrent}
                  />
                  <StepLabel
                    label={label}
                    isReached={isReached}
                    isCurrent={isCurrent}
                  />
                </div>
              )}
              {!isLast && (
                <div
                  className={cn(
                    "mx-2 h-0.5 w-8 rounded-full",
                    isCompleted ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="ml-auto flex min-w-0 items-center justify-end gap-3">
        {prevHref && (
          <Button
            asChild
            variant="ghost"
            className="text-muted-foreground h-11 shrink-0 px-4 text-base"
          >
            <Link href={prevHref}>← 이전</Link>
          </Button>
        )}
        {remainingText && (
          // lg에서는 스테퍼와 버튼만으로 줄이 꽉 차서 숨긴다.
          <p className="text-muted-foreground hidden min-w-0 text-right text-sm leading-tight text-balance break-keep sm:block lg:hidden xl:block">
            {remainingText}
          </p>
        )}
        {primaryLabel && onPrimaryClick && (
          <Button
            variant={primaryVariant}
            className="h-11 shrink-0 px-4 text-base whitespace-nowrap"
            onClick={onPrimaryClick}
            disabled={primaryPending}
          >
            {primaryPending && (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            )}
            {primaryLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

type StepCircleProps = {
  index: number;
  isCompleted: boolean;
  isCurrent: boolean;
  isNavigable?: boolean;
};

function StepCircle({
  index,
  isCompleted,
  isCurrent,
  isNavigable,
}: StepCircleProps) {
  const isFilled = isCompleted || isCurrent;

  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full text-sm",
        isCurrent && "bg-primary text-primary-foreground",
        isCompleted && "bg-muted text-foreground",
        !isFilled && "border-border text-muted-foreground border-2",
        // 정책: 이동할 수 있는 단계만 호버·키보드 포커스·누름에 강조한다. 모션 줄이기면 크기는 그대로 둔다.
        // hover:는 Tailwind v4에서 @media (hover: hover) 안에만 생성된다.
        isNavigable &&
          "transition-[background-color,scale] duration-150 ease-out motion-safe:group-hover:scale-[1.08] motion-safe:group-focus-visible:scale-[1.08] motion-safe:group-active:scale-[1.08]",
        isNavigable &&
          !isFilled &&
          "group-hover:bg-muted group-focus-visible:bg-muted group-active:bg-muted",
      )}
    >
      {isCompleted ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="5 13 10 18 19 7" />
        </svg>
      ) : (
        index + 1
      )}
    </span>
  );
}

type StepLabelProps = {
  label: string;
  isReached: boolean;
  isCurrent: boolean;
  isNavigable?: boolean;
};

function StepLabel({
  label,
  isReached,
  isCurrent,
  isNavigable,
}: StepLabelProps) {
  return (
    <span
      className={cn(
        "text-base whitespace-nowrap",
        isCurrent
          ? "text-foreground font-semibold"
          : isReached
            ? "text-foreground font-medium"
            : "text-muted-foreground font-medium",
        isNavigable &&
          "text-foreground/75 group-hover:text-foreground group-focus-visible:text-foreground group-active:text-foreground transition-colors duration-150 ease-out",
      )}
    >
      {label}
    </span>
  );
}
