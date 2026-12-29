import { DraftNotFoundError } from "@/features/draft/errors";

// 정책: 서버는 시안 소유자가 아닌 유저의 시안 데이터(텍스트, 사진) 저장·조회·삭제 요청을 거부한다.
// 시안을 조회할 때 이 조건을 함께 걸어, 남의 시안·소유자가 없는 시안·삭제된 시안을 없는 시안과 똑같이 다룬다.
// 세션이 없으면(null) 소유자가 없는 시안(user_id가 null)이 조회되므로 조건을 만들지 않고 거부한다.
export function ownedDraftWhere(currentUserId: string | null): {
  userId: string;
  deletedAt: null;
} {
  if (!currentUserId) {
    throw new DraftNotFoundError("로그인 세션이 없는 시안 요청");
  }

  return { userId: currentUserId, deletedAt: null };
}
