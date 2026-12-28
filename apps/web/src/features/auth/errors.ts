import { AppError } from "@/lib/AppError";

export class NaverEmailConflictError extends Error {}

export class EmailAlreadyRegisteredError extends AppError {
  readonly status = 409;
  readonly publicMessage = "이미 가입된 이메일입니다.";
}

export class InvalidCredentialsError extends AppError {
  readonly status = 401;
  readonly publicMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";
}

export class TermsNotAgreedError extends AppError {
  readonly status = 400;
  readonly publicMessage = "이용약관에 동의해야 가입할 수 있습니다.";
}

export class EmailNotConfirmedError extends AppError {
  readonly status = 403;
  readonly publicMessage = "이메일 인증이 아직 끝나지 않았어요.";
  readonly code = "email_not_confirmed";
}

export class EmailSendRateLimitError extends AppError {
  readonly status = 429;
  readonly publicMessage =
    "요청이 많아 잠시 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.";
}

export class VerificationCodeMismatchError extends AppError {
  readonly status = 400;
  readonly publicMessage =
    "코드가 일치하지 않아요. 메일의 코드를 다시 확인해 주세요.";
  readonly code = "code_mismatch";
}

export class VerificationCodeExpiredError extends AppError {
  readonly status = 400;
  readonly publicMessage = "인증 코드가 만료됐어요. 새 코드를 받아 주세요.";
  readonly code = "code_expired";
}
