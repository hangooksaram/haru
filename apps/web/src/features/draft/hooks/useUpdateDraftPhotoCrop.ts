"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { draftSaveScope } from "@/features/draft/lib/draftSaveScope";

import type { Draft, DraftPhoto, PhotoCrop } from "@/features/draft/types";

type UpdateDraftPhotoCropInput = {
  photoId: string;
  crop: PhotoCrop;
};

// 정책: 크롭 조정도 사진 업로드·교체·순서 변경과 같은 순서로 하나씩 저장한다. (자동 저장)
export function useUpdateDraftPhotoCrop(draftId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    scope: draftSaveScope(draftId, "photos"),
    mutationFn: async ({
      photoId,
      crop,
    }: UpdateDraftPhotoCropInput): Promise<DraftPhoto> => {
      const response = await fetch(
        `/api/drafts/${draftId}/photos/${photoId}/crop`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ crop }),
        },
      );
      if (!response.ok) throw new Error("크롭 저장에 실패했습니다.");

      return response.json() as Promise<DraftPhoto>;
    },
    onSuccess: (photo) => {
      queryClient.setQueryData<Draft>(["draft", draftId], (previous) =>
        previous
          ? {
              ...previous,
              photos: previous.photos.map((p) =>
                p.id === photo.id ? photo : p,
              ),
            }
          : previous,
      );
    },
  });
}
