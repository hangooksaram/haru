// 시안 1건의 TanStack Query 캐시 키. 조회와 캐시 갱신이 같은 키를 쓰도록 여기서만 만든다.
export function draftQueryKey(draftId: string | null) {
  return ["draft", draftId] as const;
}
