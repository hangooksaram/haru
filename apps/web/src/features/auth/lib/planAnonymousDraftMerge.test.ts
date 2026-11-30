import { describe, expect, it } from "vitest";

import { planAnonymousDraftMerge } from "./planAnonymousDraftMerge";

describe("planAnonymousDraftMerge", () => {
  it("같은 템플릿의 시안이 양쪽에 있으면 충돌로 보고 계정 쪽 시안을 보관한다", () => {
    const plan = planAnonymousDraftMerge(
      [{ id: "anon-a", templateId: "template-a" }],
      [{ id: "account-a", templateId: "template-a", isPaid: false }],
    );

    expect(plan.archives).toEqual([
      { draftId: "account-a", replacedByDraftId: "anon-a" },
    ]);
  });

  it("다른 템플릿의 시안만 있으면 충돌로 보지 않는다", () => {
    const plan = planAnonymousDraftMerge(
      [{ id: "anon-a", templateId: "template-a" }],
      [{ id: "account-b", templateId: "template-b", isPaid: false }],
    );

    expect(plan).toEqual({ paidDraftIdsToDelete: [], archives: [] });
  });

  it("계정 쪽 시안이 결제 완료 상태면 충돌로 보지 않고 소프트 삭제 대상으로 둔다", () => {
    const plan = planAnonymousDraftMerge(
      [{ id: "anon-a", templateId: "template-a" }],
      [{ id: "account-a", templateId: "template-a", isPaid: true }],
    );

    expect(plan).toEqual({
      paidDraftIdsToDelete: ["account-a"],
      archives: [],
    });
  });

  it("충돌이 나면 로그인 전 작성한 시안은 남기고 계정 쪽 시안만 보관한다", () => {
    const plan = planAnonymousDraftMerge(
      [{ id: "anon-a", templateId: "template-a" }],
      [{ id: "account-a", templateId: "template-a", isPaid: false }],
    );

    const archivedIds = plan.archives.map(({ draftId }) => draftId);
    expect(archivedIds).not.toContain("anon-a");
    expect(plan.paidDraftIdsToDelete).not.toContain("anon-a");
  });

  it("충돌이 여러 템플릿에서 나면 모두 로그인 전 작성한 시안을 남기고 계정 쪽 시안을 보관한다", () => {
    const plan = planAnonymousDraftMerge(
      [
        { id: "anon-a", templateId: "template-a" },
        { id: "anon-b", templateId: "template-b" },
      ],
      [
        { id: "account-a", templateId: "template-a", isPaid: false },
        { id: "account-b", templateId: "template-b", isPaid: false },
      ],
    );

    expect(plan.archives).toEqual([
      { draftId: "account-a", replacedByDraftId: "anon-a" },
      { draftId: "account-b", replacedByDraftId: "anon-b" },
    ]);
  });
});
