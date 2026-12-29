"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { draftQueryKey } from "@/features/draft/lib/draftQueryKey";
import { isLaterDraftStep } from "@/features/draft/lib/isLaterDraftStep";
import { requestApi } from "@/lib/requestApi";

import type { Draft, DraftStep } from "@/features/draft/types";

type Variables = {
  draftId: string;
  lastStep: DraftStep;
};

export function useUpdateDraftLastStep() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ draftId, lastStep }: Variables) => {
      await requestApi(`/api/drafts/${draftId}`, {
        method: "PATCH",
        body: { lastStep },
        errorMessage: "마지막 단계를 저장하지 못했습니다.",
      });
    },
    onSuccess: (_data, { draftId, lastStep }) => {
      queryClient.setQueryData<Draft>(draftQueryKey(draftId), (draft) =>
        draft && isLaterDraftStep(lastStep, draft.lastStep)
          ? { ...draft, lastStep }
          : draft,
      );
    },
  });
}
