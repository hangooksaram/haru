import { AppError } from "@/lib/AppError";

// 남의 시안이 존재한다는 사실이 드러나지 않도록, 본인 시안이 아닐 때도 이 에러를 던진다.
export class DraftNotFoundError extends AppError {
  readonly status = 404;
  readonly publicMessage = "시안을 찾을 수 없습니다.";
}

export class DraftNotEditableError extends AppError {
  readonly status = 409;
  readonly publicMessage = "더 이상 수정할 수 없는 시안입니다.";
}

export class DraftRestoreConflictError extends AppError {
  readonly status = 409;
  readonly publicMessage = "복구할 수 없는 시안입니다.";
}

export class DraftPhotoNotFoundError extends AppError {
  readonly status = 404;
  readonly publicMessage = "사진을 찾을 수 없습니다.";
}

export class InvalidDraftPhotoError extends AppError {
  readonly status = 400;
  readonly publicMessage = "사진 정보가 올바르지 않습니다.";
}

export class DraftClipNotFoundError extends AppError {
  readonly status = 404;
  readonly publicMessage = "클립을 찾을 수 없습니다.";
}

export class InvalidDraftClipError extends AppError {
  readonly status = 400;
  readonly publicMessage = "클립 정보가 올바르지 않습니다.";
}

// 아래 네 에러는 던지는 쪽이 사용자용 문구를 message로 넘긴다.
export class InvalidPhotoFileError extends AppError {
  readonly status = 400;
  readonly publicMessage = this.message;
}

export class InvalidClipFileError extends AppError {
  readonly status = 400;
  readonly publicMessage = this.message;
}

export class InvalidPhotoSwapError extends AppError {
  readonly status = 400;
  readonly publicMessage = this.message;
}

export class InvalidDraftTextError extends AppError {
  readonly status = 400;
  readonly publicMessage = this.message;
}
