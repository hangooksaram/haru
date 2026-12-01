"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { canRefreshThumbnail } from "@/features/template/lib/canRefreshThumbnail";

type Props = {
  templateId: string;
  snapshotTime: number | null;
};

export function ThumbnailRefreshButton({ templateId, snapshotTime }: Props) {
  const [isPending, startTransition] = useTransition();
  const [inlineMessage, setInlineMessage] = useState<string | null>(null);
  const router = useRouter();

  function handleClick() {
    setInlineMessage(null);

    startTransition(async () => {
      const response = await fetch(
        `/api/templates/${encodeURIComponent(templateId)}/thumbnail`,
        { method: "POST" },
      );
      const data = await response.json().catch(() => null);

      if (data?.success) {
        setInlineMessage("썸네일 갱신 완료");
        toast.success("썸네일 갱신 완료");
        router.refresh();
      } else {
        const message = data?.message ?? "썸네일 갱신 중 오류가 발생했습니다.";
        setInlineMessage(message);
        toast.error(message);
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {inlineMessage ? (
        <span className="text-muted-foreground text-xs">{inlineMessage}</span>
      ) : null}
      <Button
        size="sm"
        variant="outline"
        onClick={handleClick}
        disabled={!canRefreshThumbnail({ snapshotTime, isPending })}
      >
        {isPending ? "갱신 중..." : "썸네일 갱신"}
      </Button>
    </div>
  );
}
