// 정책: 시안은 소유자만 접근할 수 있다. 소유자가 없는 시안(draftUserId가 null)은 누구나 접근할 수 있다.
export function isDraftAccessible(
  draftUserId: string | null,
  currentUserId: string | null,
): boolean {
  return !draftUserId || draftUserId === currentUserId;
}
