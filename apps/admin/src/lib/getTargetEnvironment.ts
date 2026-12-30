import "server-only";

const LABELS: Record<string, string> = {
  development: "개발",
  production: "운영",
};

// 어드민이 연결된 환경. 이름(HARU_ENV)은 사람이 적는 값이라 틀릴 수 있어,
// 실제 연결 주소에서 읽은 Supabase 프로젝트 id를 함께 보여준다.
export function getTargetEnvironment() {
  const name = process.env.HARU_ENV ?? "";
  let database = "알 수 없음";
  try {
    const { username, hostname } = new URL(process.env.DATABASE_URL ?? "");
    database = username.split(".")[1] ?? hostname;
  } catch {
    // 주소가 없거나 형식이 다르면 알 수 없음으로 보여준다.
  }

  return {
    label: LABELS[name] ?? "환경 미설정",
    isProduction: name === "production",
    database,
  };
}
