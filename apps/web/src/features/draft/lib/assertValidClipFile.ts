import {
  ALLOWED_CLIP_MIME_TYPES,
  MAX_CLIP_FILE_SIZE_BYTES,
} from "@/features/draft/constants";
import { InvalidClipFileError } from "@/features/draft/errors";

export function assertValidClipFile(file: {
  contentType: string;
  size: number;
}): void {
  if (
    !ALLOWED_CLIP_MIME_TYPES.includes(
      file.contentType as (typeof ALLOWED_CLIP_MIME_TYPES)[number],
    )
  ) {
    throw new InvalidClipFileError(
      `지원하지 않는 파일 형식입니다: ${file.contentType}`,
    );
  }

  if (file.size > MAX_CLIP_FILE_SIZE_BYTES) {
    throw new InvalidClipFileError("파일 용량이 200MB를 초과합니다.");
  }
}
