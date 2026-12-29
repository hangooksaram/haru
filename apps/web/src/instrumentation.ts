import { findMissingServerEnv } from "@/lib/serverEnv";

// 서버가 시작될 때 한 번 실행된다. 하나가 빠졌다고 사이트 전체가 멈추지 않도록 로그만 남긴다.
export function register() {
  const missingKeys = findMissingServerEnv();
  if (missingKeys.length === 0) return;

  console.error(`[env] 설정되지 않은 환경변수: ${missingKeys.join(", ")}`);
}
