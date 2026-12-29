import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerEnv } from "@/lib/serverEnv";

// 서비스 롤 키를 써서 RLS(DB 접근 규칙)를 모두 무시하는 관리자용 클라이언트.
// 유저 요청을 처리할 때는 ./server의 createServerClient를 쓰고, 이건 계정 생성·삭제 같은 관리 작업에만 쓴다.
// 빌드 시점(환경변수 미설정)에 모듈 평가만으로 실패하지 않도록 지연 생성한다.
let client: SupabaseClient | undefined;

export function getSupabaseAdminClient(): SupabaseClient {
  if (!client) {
    client = createClient(
      getServerEnv("SUPABASE_URL"),
      getServerEnv("SUPABASE_SERVICE_ROLE_KEY"),
    );
  }

  return client;
}
