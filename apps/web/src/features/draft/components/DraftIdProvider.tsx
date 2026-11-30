"use client";

import { createContext, useContext } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { useDraftAcknowledged } from "@/features/draft/components/DraftAcknowledgedProvider";
import {
  currentDraftQueryKey,
  useCurrentDraft,
} from "@/features/draft/hooks/useCurrentDraft";

import type { CurrentDraft } from "@/features/draft/types";

type DraftIdContextValue = {
  draftId: string | null | undefined;
  setDraftId: (id: string) => void;
  clearDraftId: () => void;
  isFreshlyCreated: boolean;
  acknowledgeResume: () => void;
};

const DraftIdContext = createContext<DraftIdContextValue | null>(null);

type Props = {
  templateId: string;
  children: React.ReactNode;
};

export function DraftIdProvider({ templateId, children }: Props) {
  const queryClient = useQueryClient();
  const { data: currentDraft } = useCurrentDraft(templateId);
  const { isAcknowledged, acknowledge } = useDraftAcknowledged();

  // 조회 중이거나 실패하면 undefined, 시안이 없으면 null.
  // 실패를 null로 두면 기존 시안이 있는데도 새 시안을 만들게 된다.
  const draftId =
    currentDraft === undefined ? undefined : (currentDraft?.id ?? null);

  // 새로 만든 시안은 아직 last_step이 첫 단계라 resumeStep도 기본정보다.
  function setDraftId(id: string) {
    acknowledge(id);
    const createdDraft: CurrentDraft = { id, resumeStep: "basic_info" };
    queryClient.setQueryData<CurrentDraft | null>(
      currentDraftQueryKey(templateId),
      createdDraft,
    );
  }

  function clearDraftId() {
    queryClient.setQueryData<CurrentDraft | null>(
      currentDraftQueryKey(templateId),
      null,
    );
  }

  function acknowledgeResume() {
    if (draftId) acknowledge(draftId);
  }

  const value: DraftIdContextValue = {
    draftId,
    setDraftId,
    clearDraftId,
    isFreshlyCreated: draftId ? isAcknowledged(draftId) : false,
    acknowledgeResume,
  };

  return (
    <DraftIdContext.Provider value={value}>{children}</DraftIdContext.Provider>
  );
}

export function useDraftId() {
  const context = useContext(DraftIdContext);

  if (!context) {
    throw new Error(
      "useDraftId는 DraftIdProvider 안에서만 사용할 수 있습니다.",
    );
  }

  return context;
}
