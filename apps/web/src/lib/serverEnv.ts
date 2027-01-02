// 서버에서만 쓰는 환경변수. 새로 추가하면 여기에도 넣어야 서버 시작 때 누락을 알 수 있다.
export const SERVER_ENV_KEYS = [
  "APP_URL",
  "CREATOMATE_API_KEY",
  "CREATOMATE_WEBHOOK_SECRET",
  "DATABASE_URL",
  "NAVER_CLIENT_ID",
  "NAVER_CLIENT_SECRET",
  "PHOTO_CROP_URL_SECRET",
  "R2_ACCESS_KEY_ID",
  "R2_ACCOUNT_ID",
  "R2_CLIP_BUCKET",
  "R2_SECRET_ACCESS_KEY",
  "R2_TEMPLATE_BASE_URL",
  "R2_THUMBNAIL_BASE_URL",
  "R2_VIDEO_BUCKET",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_URL",
  "TOSS_PAYMENTS_SECRET_KEY",
  "TOSS_PAYMENTS_SECURITY_KEY",
] as const;

type ServerEnvKey = (typeof SERVER_ENV_KEYS)[number];

// 값이 없으면 undefined로 요청을 보내지 않고, 어떤 환경변수가 빠졌는지 바로 알 수 있게 에러를 던진다.
// 빌드할 때는 값이 없을 수 있으므로 모듈 최상위가 아니라 함수 안에서 호출한다.
export function getServerEnv(key: ServerEnvKey): string {
  const value = process.env[key];
  if (!value) throw new Error(`환경변수 ${key}가 설정되지 않았습니다.`);

  return value;
}

export function findMissingServerEnv(): ServerEnvKey[] {
  return SERVER_ENV_KEYS.filter((key) => !process.env[key]);
}
