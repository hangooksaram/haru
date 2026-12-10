"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { DRAFT_PHOTOS_BUCKET } from "@/features/draft/constants";
import { computeAutoCrop } from "@/features/draft/lib/computeAutoCrop";
import { draftSaveScope } from "@/features/draft/lib/draftSaveScope";
import { processPhotoFile } from "@/features/draft/lib/processPhotoFile";
import { createClient } from "@/lib/supabase/client";

import type { Draft, DraftPhoto, PhotoCrop } from "@/features/draft/types";

type ReplaceDraftPhotoInput = {
  photoId: string;
  file: File;
  // 교체할 사진이 들어갈 슬롯의 ratio
  ratio: number;
};

type ReplaceResult = DraftPhoto & { isBlurryWarning: boolean };

async function requestReplaceUploadUrl(
  draftId: string,
  photoId: string,
  file: File,
): Promise<{ path: string; token: string }> {
  const response = await fetch(
    `/api/drafts/${draftId}/photos/${photoId}/upload-url`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: file.type,
        size: file.size,
      }),
    },
  );
  if (!response.ok) throw new Error("사진 교체에 실패했습니다.");

  return response.json() as Promise<{ path: string; token: string }>;
}

async function uploadReplacementToStorage(
  path: string,
  token: string,
  file: File,
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.storage
    .from(DRAFT_PHOTOS_BUCKET)
    .uploadToSignedUrl(path, token, file);
  if (error) throw new Error("사진 교체에 실패했습니다.");
}

async function confirmReplace(
  draftId: string,
  photoId: string,
  path: string,
  crop: PhotoCrop,
): Promise<DraftPhoto> {
  const response = await fetch(`/api/drafts/${draftId}/photos/${photoId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, crop }),
  });
  if (!response.ok) throw new Error("사진 교체에 실패했습니다.");

  return response.json() as Promise<DraftPhoto>;
}

export function useReplaceDraftPhoto(draftId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    scope: draftSaveScope(draftId, "photos"),
    mutationFn: async ({
      photoId,
      file,
      ratio,
    }: ReplaceDraftPhotoInput): Promise<ReplaceResult> => {
      const processed = await processPhotoFile(file);
      const { path, token } = await requestReplaceUploadUrl(
        draftId,
        photoId,
        processed.file,
      );
      await uploadReplacementToStorage(path, token, processed.file);
      // 정책: 사진을 교체하면 새 사진을 다시 자동 크롭한다.
      const photo = await confirmReplace(
        draftId,
        photoId,
        path,
        computeAutoCrop(processed.imageAspect, ratio),
      );

      return { ...photo, isBlurryWarning: processed.isBlurryWarning };
    },
    onSuccess: (result) => {
      const photo: DraftPhoto = {
        id: result.id,
        name: result.name,
        position: result.position,
        url: result.url,
        crop: result.crop,
        croppedUrl: result.croppedUrl,
      };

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
