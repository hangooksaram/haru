"use client";

import { useEffect, useState } from "react";

import { Check, CloudAlert, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { DraftTextSaveStatus } from "@/features/draft/hooks/useDraftTexts";

const SAVED_HIDE_DELAY_MS = 1000;

type Props = {
  status: DraftTextSaveStatus;
  // 넘기면 저장 실패 시 다시 시도 버튼을 보여준다. 사진은 슬롯별 재시도를 쓰므로 넘기지 않는다.
  onRetry?: () => void;
};

// 정책: 저장 중·저장됨은 흐리게, 저장 실패는 빨간색으로 강조해 표시한다. 대기 상태는 표시하지 않는다.
export function DraftSaveStatus({ status, onRetry }: Props) {
  const [prevStatus, setPrevStatus] = useState(status);
  const [isSavedHidden, setIsSavedHidden] = useState(false);

  // 상태가 바뀌면(새 저장 시작 등) 숨김을 풀어 다시 보여준다.
  if (status !== prevStatus) {
    setPrevStatus(status);
    setIsSavedHidden(false);
  }

  // 정책: 저장됨이 된 뒤 1초 동안 새 저장이 없으면 서서히 숨긴다.
  // 그 사이 상태가 바뀌면 타이머를 취소하고, 다시 저장됨이 되면 처음부터 센다.
  useEffect(() => {
    if (status !== "saved") return;
    const timer = setTimeout(() => setIsSavedHidden(true), SAVED_HIDE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  if (status === "idle") return null;

  if (status === "error") {
    return (
      <div
        role="alert"
        className="text-destructive inline-flex h-7 shrink-0 items-center gap-1 text-sm font-medium whitespace-nowrap"
      >
        <CloudAlert className="size-3.5" aria-hidden="true" />
        저장 실패
        {onRetry && (
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-destructive h-auto px-1 text-sm underline"
            onClick={onRetry}
          >
            다시 시도
          </Button>
        )}
      </div>
    );
  }

  return (
    <p
      aria-hidden={isSavedHidden || undefined}
      className={cn(
        "text-muted-foreground inline-flex h-7 shrink-0 items-center gap-1 text-sm whitespace-nowrap transition-opacity duration-300",
        isSavedHidden && "opacity-0",
      )}
    >
      {status === "saving" ? (
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Check className="size-3.5" aria-hidden="true" />
      )}
      {status === "saving" ? "저장 중…" : "저장됨"}
    </p>
  );
}
