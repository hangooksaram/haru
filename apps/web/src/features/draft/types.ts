// 크롭 영역. 원본 크기 대비 비율(0~1)이라 사진을 줄여 올려도 같은 값을 쓴다.
export type PhotoCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type DraftPhoto = {
  id: string;
  // 템플릿 사진 항목의 id
  name: string;
  position: number;
  // 원본 사진. 위치 조정 화면과 썸네일에 쓴다.
  url: string;
  crop: PhotoCrop;
  // 서버가 crop 영역으로 잘라 주는 주소. 미리보기에 쓴다.
  croppedUrl: string;
};

// 제작용 파일로 자르는 작업의 상태. DB draft_clips.trim_status 값
export type ClipTrimStatus = "trimming" | "ready" | "failed";

export type DraftClip = {
  // 템플릿 클립 항목의 id
  name: string;
  // 원본 클립. 구간 선택 화면과 미리보기에 쓴다.
  url: string;
  // 구간 시작 시각(초). 구간 길이는 템플릿 클립 항목의 duration이다.
  startTime: number;
  trimStatus: ClipTrimStatus;
};

export type DraftSavedText = {
  // 템플릿 입력 항목의 id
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
  clips: DraftClip[];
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
