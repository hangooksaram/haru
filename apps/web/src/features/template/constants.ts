// 공개 템플릿 목록을 다시 조회하는 간격. 어드민에서 바꾼 내용이 최대 이 시간만큼 늦게 보인다.
// 어드민은 별도 앱이라 web의 캐시를 직접 비울 수 없어 시간으로만 갱신한다.
export const PUBLIC_TEMPLATES_REVALIDATE_SECONDS = 60;

// 유저에게 보여줄 템플릿의 조회 조건. 파일을 등록하지 않은 예전 템플릿은 입력 항목도 미리보기도 없어 제외한다.
export const PUBLIC_TEMPLATE_WHERE = {
  isActive: true,
  storagePath: { not: null },
};

// 템플릿 파일의 주소 앞부분. next.config.ts의 rewrites가 R2 템플릿 버킷으로 연결한다.
export const TEMPLATE_FILES_PATH = "/template-files";
