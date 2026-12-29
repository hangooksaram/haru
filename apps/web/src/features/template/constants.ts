// 공개 템플릿 목록을 다시 조회하는 간격. 어드민에서 바꾼 내용이 최대 이 시간만큼 늦게 보인다.
// 어드민은 별도 앱이라 web의 캐시를 직접 비울 수 없어 시간으로만 갱신한다.
export const PUBLIC_TEMPLATES_REVALIDATE_SECONDS = 60;
