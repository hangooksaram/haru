type AnonymousDraft = {
  id: string;
  templateId: string;
};

type AccountDraft = {
  id: string;
  templateId: string;
  isPaid: boolean;
};

export type AnonymousDraftMergePlan = {
  // 결제 완료라 충돌로 보지 않고 소프트 삭제할 계정 시안
  paidDraftIdsToDelete: string[];
  // 충돌로 보관(소프트 삭제)할 계정 시안과, 그 시안을 대체할 로그인 전 시안
  archives: { draftId: string; replacedByDraftId: string }[];
};

// 익명 유저의 시안(삭제되지 않은 것)을 기존 계정으로 옮길 때 계정 쪽 시안을 어떻게 처리할지 정한다.
// 로그인 전 시안은 모두 계정으로 옮기므로 계획에 넣지 않는다.
export function planAnonymousDraftMerge(
  anonymousDrafts: AnonymousDraft[],
  accountDrafts: AccountDraft[],
): AnonymousDraftMergePlan {
  const plan: AnonymousDraftMergePlan = {
    paidDraftIdsToDelete: [],
    archives: [],
  };

  for (const anonymousDraft of anonymousDrafts) {
    const accountDraft = accountDrafts.find(
      ({ templateId }) => templateId === anonymousDraft.templateId,
    );
    if (!accountDraft) continue;

    if (accountDraft.isPaid) {
      plan.paidDraftIdsToDelete.push(accountDraft.id);
      continue;
    }

    plan.archives.push({
      draftId: accountDraft.id,
      replacedByDraftId: anonymousDraft.id,
    });
  }

  return plan;
}
