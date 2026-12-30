"use client";

import { DraftPreviewFrame } from "@/features/draft/components/DraftPreviewFrame";
import { useDraftPreview } from "@/features/draft/hooks/useDraftPreview";

import type { useDraft } from "@/features/draft/hooks/useDraft";
import type { DraftPhoto, DraftSavedText } from "@/features/draft/types";

type Props = {
  templateId: string;
  photos: DraftPhoto[];
  texts: DraftSavedText[];
  refetchDraft: ReturnType<typeof useDraft>["refetch"];
};

export function DraftVideoPreview({
  templateId,
  photos,
  texts,
  refetchDraft,
}: Props) {
  const { containerRef, aspectRatio, isLoading, isBuffering, error } =
    useDraftPreview({
      templateId,
      photos,
      texts,
      refetchDraft,
      autoplay: true,
    });

  return (
    <DraftPreviewFrame
      containerRef={containerRef}
      isLoading={isLoading}
      isBuffering={isBuffering}
      error={error}
      aspectRatio={aspectRatio}
    />
  );
}
