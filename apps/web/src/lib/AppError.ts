// API 응답으로 내보내도 되는 에러. message는 로그용이고, publicMessage가 사용자에게 보인다.
export abstract class AppError extends Error {
  abstract readonly status: number;
  abstract readonly publicMessage: string;
  // 화면이 에러 종류를 구분해야 할 때만 쓴다.
  readonly code?: string;
}
