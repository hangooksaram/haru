import type { DraftStep } from "@/features/draft/types";

export const DRAFT_PHOTOS_BUCKET = "draft-photos";

export const ALLOWED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_PHOTO_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_CLIP_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
] as const;

export const MAX_CLIP_FILE_SIZE_BYTES = 200 * 1024 * 1024;

export const MAX_PHOTO_LONG_EDGE_PX = 1920;

export const MIN_PHOTO_SHORT_EDGE_PX = 720;

// 시안 단계 순서. drafts.last_step은 이 순서로 앞뒤를 비교한다.
export const DRAFT_STEP_ORDER: DraftStep[] = [
  "basic_info",
  "photos",
  "subtitle",
  "payment",
];

// 계정 연결로 시안 충돌이 났음을 로그인 후 돌아갈 주소에 표시하는 쿼리 파라미터. 값은 "1".
export const DRAFT_CONFLICT_PARAM = "draftConflict";

// drafts.last_step 값과 시안 단계 주소(/draft/{templateId}/{segment})의 대응.
export const DRAFT_STEP_SEGMENTS: Record<DraftStep, string> = {
  basic_info: "basic-info",
  photos: "photos",
  subtitle: "subtitle",
  payment: "payment",
};

// 정책: 기본정보는 공백을 포함해 20자까지 입력할 수 있다. 자막은 템플릿이 정한 글자 수를 따른다.
export const BASIC_INFO_MAX_LENGTH = 20;

// 공백 = 유니코드 공백 문자(스페이스·탭·줄바꿈·전각 공백 등, \s로 커버)
// + 화면에 보이지 않는 문자(제로폭 공백, 한글 채움 문자).
// trim()은 제로폭 공백·한글 채움 문자를 지우지 않으므로 직접 정의한다. 정규식 문자 클래스 안에 넣어 쓴다.
export const BLANK_CHARS = "\\s\\u200b\\u115f\\u1160\\u3164\\uffa0";
