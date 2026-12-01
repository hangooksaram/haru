import { CloudAlert, CloudCheck, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { DraftTextSaveStatus } from "@/features/draft/hooks/useDraftTexts";

type Props = {
  status: DraftTextSaveStatus;
  // 넘기면 저장 실패 시 다시 시도 버튼을 보여준다. 사진은 슬롯별 재시도를 쓰므로 넘기지 않는다.
  onRetry?: () => void;
};

// 정책: 저장 중·저장됨은 흐리게, 저장 실패는 빨간색으로 강조해 표시한다. 대기 상태는 표시하지 않는다.
export function DraftSaveStatus({ status, onRetry }: Props) {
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
    <p className="text-muted-foreground inline-flex h-7 shrink-0 items-center gap-1 text-sm whitespace-nowrap">
      {status === "saving" ? (
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <CloudCheck className="size-3.5" aria-hidden="true" />
      )}
      {status === "saving" ? "저장 중…" : "저장됨"}
    </p>
  );
}
