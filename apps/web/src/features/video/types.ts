import type { DraftStep } from "@/features/draft/types";

export type EditingDraftVideo = {
  id: string;
  templateId: string;
  templateName: string;
  templateThumbnailUrl: string | null;
  updatedAt: Date;
  resumeStep: DraftStep;
};

export type PendingOrderVideo = {
  id: string;
  templateId: string;
  templateName: string;
  templateThumbnailUrl: string | null;
  updatedAt: Date;
};

export type PurchasedOrderVideo = {
  id: string;
  templateId: string;
  templateName: string;
  templateThumbnailUrl: string | null;
  purchasedAt: Date;
} & OrderVideoState;

// 주문의 현재 영상 제작 상태
export type OrderVideoState = {
  // 가장 최근 제작 요청(videos row)의 상태. 제작 요청 기록이 없으면 null
  videoStatus: "rendering" | "succeeded" | "failed" | null;
  // 완성 영상의 서명 URL. 완료(succeeded)일 때만 있다.
  videoUrl: string | null;
  // 실패 원인. 개발 환경에서만 채운다.
  errorMessage: string | null;
};

export type VideoRequestValidation = {
  passed: boolean;
  // 통과하지 못한 이유 전체
  errors: string[];
  // 자르는 중인 클립만 남았는지. 유저가 고칠 내용이 없어 기다리면 통과한다.
  isWaitingForClips: boolean;
};
