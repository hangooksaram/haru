import { InvalidDraftClipError } from "@/features/draft/errors";

// 업로드 URL을 발급할 때 정한 `${draftId}/original/파일명` 형식의 경로만 허용한다.
export function assertDraftClipPath(draftId: string, path: string): void {
  const [folder, kind, fileName, ...rest] = path.split("/");

  if (
    folder !== draftId ||
    kind !== "original" ||
    !fileName ||
    rest.length > 0
  ) {
    throw new InvalidDraftClipError(
      `시안 ${draftId}의 클립 경로가 아닙니다: ${path}`,
    );
  }
}
