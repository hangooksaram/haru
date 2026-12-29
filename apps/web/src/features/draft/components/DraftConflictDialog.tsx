"use client";

import { useEffect } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDraftAcknowledged } from "@/features/draft/components/DraftAcknowledgedProvider";
import { useDraftId } from "@/features/draft/components/DraftIdProvider";
import {
  DRAFT_CONFLICT_PARAM,
  DRAFT_STEP_SEGMENTS,
} from "@/features/draft/constants";
import { DraftRestoreConflictError } from "@/features/draft/errors";
import { currentDraftQueryKey } from "@/features/draft/hooks/useCurrentDraft";
import { useDraftConflict } from "@/features/draft/hooks/useDraftConflict";
import { useRestoreDraft } from "@/features/draft/hooks/useRestoreDraft";

import type { CurrentDraft } from "@/features/draft/types";

type Props = {
  templateId: string;
};

function formatUpdatedAt(updatedAt: string): string {
  return new Date(updatedAt).toLocaleString("ko-KR", {
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// 정책: 로그인 후 돌아온 화면이 충돌한 템플릿의 시안 생성 스텝이면 이어갈 시안을 고르는 모달을 띄운다.
// 닫기 없이 둘 중 하나를 고르게 한다.
export function DraftConflictDialog({ templateId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { draftId } = useDraftId();
  const { acknowledge } = useDraftAcknowledged();
  const hasConflictParam = searchParams.get(DRAFT_CONFLICT_PARAM) === "1";
  const { data: conflict, isError } = useDraftConflict(
    hasConflictParam && draftId ? draftId : null,
  );
  const { mutate: restore, isPending, error } = useRestoreDraft();

  const paramsWithoutConflict = new URLSearchParams(searchParams.toString());
  paramsWithoutConflict.delete(DRAFT_CONFLICT_PARAM);
  const queryWithoutConflict = paramsWithoutConflict.toString();
  const pathWithoutConflict = queryWithoutConflict
    ? `${pathname}?${queryWithoutConflict}`
    : pathname;

  // 이 템플릿에는 충돌이 없으면(다른 템플릿에서 난 충돌 등) 묻지 않고 표시만 지운다.
  const hasNoConflictHere = hasConflictParam && (conflict === null || isError);
  useEffect(() => {
    if (hasNoConflictHere) router.replace(pathWithoutConflict);
  }, [hasNoConflictHere, pathWithoutConflict, router]);

  // 정책: 유저가 시안을 고르면 주소의 충돌 표시를 지운다. (새로고침해도 모달이 다시 뜨지 않게)
  function removeConflictParam() {
    router.replace(pathWithoutConflict);
  }

  if (!hasConflictParam || !conflict) return null;

  // 정책: 로그인 전 작성한 시안을 고르면 원래 하던 동작(결제 등)을 이어간다.
  function handleKeepCurrent() {
    if (!conflict) return;
    acknowledge(conflict.current.id);
    removeConflictParam();
  }

  // 정책: 계정에 있던 시안을 고르면 그 시안을 복구하고 last_step(필수 항목이 빈 단계가 있으면 그 첫 단계)으로 이동한다.
  function handleRestoreReplaced() {
    if (!conflict) return;
    restore(conflict.replaced.id, {
      onSuccess: (restored) => {
        queryClient.setQueryData<CurrentDraft | null>(
          currentDraftQueryKey(templateId),
          restored,
        );
        acknowledge(restored.id);
        router.replace(
          `/draft/${templateId}/${DRAFT_STEP_SEGMENTS[restored.resumeStep]}`,
        );
      },
      onError: (restoreError) => {
        // 이미 처리된 요청 등 복구 조건이 맞지 않으면 서버 기준 현재 시안으로 다시 맞춘다.
        if (restoreError instanceof DraftRestoreConflictError) {
          void queryClient.invalidateQueries({
            queryKey: currentDraftQueryKey(templateId),
          });
          removeConflictParam();
        }
      },
    });
  }

  return (
    <Dialog open>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>어떤 시안으로 이어갈까요?</DialogTitle>
          <DialogDescription>
            이 템플릿으로 작성한 시안이 계정에 이미 있어요. 고르지 않은 시안은
            삭제돼요.
          </DialogDescription>
        </DialogHeader>
        {error && !(error instanceof DraftRestoreConflictError) && (
          <p className="text-destructive text-sm font-medium">
            시안을 불러오지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            variant="outline"
            className="h-auto flex-col items-start py-3"
            onClick={handleRestoreReplaced}
            disabled={isPending}
          >
            <span className="font-semibold">계정에 있던 시안</span>
            <span className="text-muted-foreground text-xs">
              {formatUpdatedAt(conflict.replaced.updatedAt)} 수정
            </span>
          </Button>
          <Button
            variant="secondary"
            className="h-auto flex-col items-start py-3"
            onClick={handleKeepCurrent}
            disabled={isPending}
          >
            <span className="font-semibold">로그인 전 작성한 시안</span>
            <span className="text-xs opacity-80">
              {formatUpdatedAt(conflict.current.updatedAt)} 수정
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
