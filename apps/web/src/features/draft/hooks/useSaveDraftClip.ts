"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  clipTrimStatusQueryKey,
  draftClipMutationKey,
} from "@/features/draft/lib/draftClipKeys";
import { draftQueryKey } from "@/features/draft/lib/draftQueryKey";
import { draftSaveScope } from "@/features/draft/lib/draftSaveScope";
import { uploadClipFile } from "@/features/draft/lib/uploadClipFile";
import { requestApiJson } from "@/lib/requestApi";

import type { Draft, DraftClip } from "@/features/draft/types";
import type { QueryClient } from "@tanstack/react-query";

export type ClipUpload = {
  file: File;
  // 유저가 구간을 고르는 동안 업로드를 먼저 시작하므로, 시작 시각은 나중에 정해진다.
  startTime: Promise<number>;
};

type SaveDraftClipInput = ClipUpload & {
  onProgress: (percent: number) => void;
};

async function applySavedClip(
  queryClient: QueryClient,
  draftId: string,
  clip: DraftClip,
) {
  // 저장하기 전에 조회한 자르기 상태가 뒤늦게 반영되지 않게 한다.
  await queryClient.cancelQueries({
    queryKey: clipTrimStatusQueryKey(draftId),
  });
  queryClient.setQueryData<Draft>(draftQueryKey(draftId), (previous) =>
    previous
      ? {
          ...previous,
          clips: [
            ...previous.clips.filter(({ name }) => name !== clip.name),
            clip,
          ],
        }
      : previous,
  );
}

// 클립을 새로 올리거나 교체한다.
export function useSaveDraftClip(draftId: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: draftClipMutationKey(draftId),
    scope: draftSaveScope(draftId, `clip-${name}`),
    mutationFn: async ({
      file,
      startTime,
      onProgress,
    }: SaveDraftClipInput): Promise<DraftClip> => {
      const { path, uploadUrl } = await requestApiJson<{
        path: string;
        uploadUrl: string;
      }>(`/api/drafts/${draftId}/clips/upload-url`, {
        method: "POST",
        body: { name, contentType: file.type, size: file.size },
        errorMessage: "클립 업로드에 실패했습니다.",
      });
      await uploadClipFile(uploadUrl, file, onProgress);

      return requestApiJson<DraftClip>(`/api/drafts/${draftId}/clips/${name}`, {
        method: "PUT",
        body: { path, startTime: await startTime },
        errorMessage: "클립 업로드에 실패했습니다.",
      });
    },
    onSuccess: (clip) => applySavedClip(queryClient, draftId, clip),
    // 업로드하는 동안 다른 단계로 이동해도 실패를 알 수 있게 토스트로 안내한다.
    onError: () => {
      const hasClip = queryClient
        .getQueryData<Draft>(draftQueryKey(draftId))
        ?.clips.some((clip) => clip.name === name);

      toast.error(
        hasClip
          ? "클립을 교체하지 못했어요. 원래 클립은 그대로 있어요."
          : "클립을 올리지 못했어요. 다시 시도해 주세요.",
      );
    },
  });
}

// 원본은 그대로 두고 구간만 바꾼다. 자르기에 실패한 클립을 다시 자를 때도 쓴다.
export function useUpdateDraftClipStartTime(draftId: string, name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: draftClipMutationKey(draftId),
    scope: draftSaveScope(draftId, `clip-${name}`),
    mutationFn: (startTime: number) =>
      requestApiJson<DraftClip>(`/api/drafts/${draftId}/clips/${name}`, {
        method: "PATCH",
        body: { startTime },
        errorMessage: "구간을 저장하지 못했습니다.",
      }),
    onSuccess: (clip) => applySavedClip(queryClient, draftId, clip),
    onError: () => toast.error("구간을 저장하지 못했어요. 다시 시도해 주세요."),
  });
}
