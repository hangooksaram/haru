// 클립을 저장하는 mutation의 키. 저장 중인지 화면 어디서나 확인할 수 있게 한다.
export function draftClipMutationKey(draftId: string) {
  return ["save-draft-clip", draftId] as const;
}

// 자르기 상태를 다시 조회하는 쿼리의 키
export function clipTrimStatusQueryKey(draftId: string | null) {
  return ["draft-clip-trim-status", draftId] as const;
}
