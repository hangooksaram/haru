import { AppError } from "@/lib/AppError";

export class CreatomateRequestError extends Error {}
export class VideoRenderNotAllowedError extends Error {}

export class VideoRequestInvalidError extends AppError {
  readonly status = 422;
  readonly publicMessage = "영상 요청 검증에 실패했습니다.";
}
