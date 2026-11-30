export type DraftPhoto = {
  id: string;
  name: string;
  position: number;
  url: string;
};

export type DraftSavedText = {
  name: string;
  text: string;
};

// DB drafts.last_step 값. 유저가 가장 멀리 진행한 시안 단계.
export type DraftStep = "basic_info" | "photos" | "subtitle" | "payment";

export type Draft = {
  id: string;
  templateId: string;
  templateName: string;
  status: "editing" | "converting";
  photos: DraftPhoto[];
  texts: DraftSavedText[];
  lastStep: DraftStep;
  // 이어서 작성할 때 이동할 단계. last_step 이전에 필수 항목이 빈 단계가 있으면 그 첫 단계다.
  resumeStep: DraftStep;
};

// 유저가 이 템플릿으로 이어 쓸 현재 시안. 시안 생성 스텝 진입과 템플릿 전환에서 쓴다.
export type CurrentDraft = {
  id: string;
  resumeStep: DraftStep;
};

// 계정 연결 충돌로 이어갈 시안을 고를 때 보여줄 두 시안.
// current: 로그인 전 작성한 시안, replaced: 충돌로 보관된 계정 쪽 시안
export type DraftConflict = {
  current: { id: string; updatedAt: string };
  replaced: { id: string; updatedAt: string };
};

export type DraftTextInput = {
  type: string;
  name: string;
  text: string;
};
