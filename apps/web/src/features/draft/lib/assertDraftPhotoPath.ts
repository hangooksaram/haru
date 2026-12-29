import { InvalidDraftPhotoError } from "@/features/draft/errors";

// 업로드 URL을 발급할 때 정한 `${draftId}/파일명` 형식의 경로만 허용한다.
export function assertDraftPhotoPath(draftId: string, path: string): void {
  const [folder, fileName, ...rest] = path.split("/");

  if (folder !== draftId || !fileName || rest.length > 0) {
    throw new InvalidDraftPhotoError(
      `시안 ${draftId}의 사진 경로가 아닙니다: ${path}`,
    );
  }
}
