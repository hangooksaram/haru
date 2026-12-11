"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  replaceCount: number | null;
  // 남은 자리가 없어 못 올리는 사진 등, 확인 창 안에 함께 보여줄 안내
  notes: string[];
  onConfirm: () => void;
  onCancel: () => void;
};

// 정책: 드롭으로 기존 사진이 교체되는 경우에는 반영 전에 한 번 확인받는다.
export function PhotoReplaceConfirmDialog({
  replaceCount,
  notes,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Dialog
      open={replaceCount !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>기존 사진 {replaceCount}장을 교체할까요?</DialogTitle>
          <DialogDescription>
            {[...notes, "교체한 사진은 되돌릴 수 없어요."].join(" ")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            취소
          </Button>
          <Button variant="secondary" onClick={onConfirm}>
            교체하기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
