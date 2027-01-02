"use client";

import { useIsMutating } from "@tanstack/react-query";

import { draftClipMutationKey } from "@/features/draft/lib/draftClipKeys";

export function useIsDraftClipSaving(draftId: string): boolean {
  return useIsMutating({ mutationKey: draftClipMutationKey(draftId) }) > 0;
}
