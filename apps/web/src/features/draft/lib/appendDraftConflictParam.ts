import { DRAFT_CONFLICT_PARAM } from "@/features/draft/constants";

// 로그인 후 돌아갈 주소(앱 내부 경로)에 시안 충돌 표시를 붙인다.
export function appendDraftConflictParam(path: string): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.set(DRAFT_CONFLICT_PARAM, "1");

  return `${url.pathname}${url.search}${url.hash}`;
}
