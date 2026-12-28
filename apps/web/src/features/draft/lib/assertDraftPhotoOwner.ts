import { DraftPhotoNotFoundError } from "@/features/draft/errors";
import { isDraftAccessible } from "@/features/draft/lib/isDraftAccessible";

// 남의 사진이 존재한다는 사실이 드러나지 않도록 없는 사진과 같은 에러를 던진다.
export function assertDraftPhotoOwner(
  photoId: string,
  draftUserId: string | null,
  currentUserId: string | null,
): void {
  if (!isDraftAccessible(draftUserId, currentUserId)) {
    throw new DraftPhotoNotFoundError(photoId);
  }
}
