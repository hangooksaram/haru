import type { DraftPhotoGroup } from "@/features/draft/components/DraftPhotoGrid";
import type { DraftPhotoSlotStatus } from "@/features/draft/components/DraftPhotoItem";
import type { PhotoLabelGroup } from "@/features/draft/lib/groupPhotoLabels";
import type { DraftPhoto } from "@/features/draft/types";

type SlotStates = {
  uploadingLabels: ReadonlySet<string>;
  failedLabels: ReadonlySet<string>;
  blurryPhotoIds: ReadonlySet<string>;
};

// 라벨별 슬롯에 올린 사진과 업로드 상태를 합쳐 사진 목록에 보여줄 형태로 만든다.
export function buildDraftPhotoGroups(
  labelGroups: PhotoLabelGroup[],
  photos: DraftPhoto[],
  { uploadingLabels, failedLabels, blurryPhotoIds }: SlotStates,
): DraftPhotoGroup[] {
  const photoByLabel = new Map(photos.map((photo) => [photo.name, photo]));

  return labelGroups.map((group) => ({
    id: group.id,
    label: group.label,
    slots: group.slotNames.map((name) => {
      const photo = photoByLabel.get(name) ?? null;
      const status: DraftPhotoSlotStatus = uploadingLabels.has(name)
        ? "uploading"
        : failedLabels.has(name)
          ? "failed"
          : "empty";

      return {
        name,
        photo,
        status,
        isBlurry: photo !== null && blurryPhotoIds.has(photo.id),
      };
    }),
  }));
}
