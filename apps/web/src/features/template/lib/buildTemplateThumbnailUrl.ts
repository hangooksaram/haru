type Params = {
  thumbnailStoragePath: string | null;
  thumbnailUpdatedAt: Date | null;
};

// 템플릿 썸네일 URL은 여기서만 만든다. DB에는 경로만 두고 이미지 도메인(R2_THUMBNAIL_BASE_URL)은 환경 설정에서 붙인다.
// 같은 경로에 덮어쓰므로 갱신 시각을 ?v=로 붙여, 갱신할 때마다 URL이 바뀌어 브라우저·CDN 캐시가 이전 이미지를 보여주지 않게 한다.
export function buildTemplateThumbnailUrl({
  thumbnailStoragePath,
  thumbnailUpdatedAt,
}: Params): string | null {
  if (!thumbnailStoragePath || !thumbnailUpdatedAt) return null;

  return `${process.env.R2_THUMBNAIL_BASE_URL}/${thumbnailStoragePath}?v=${thumbnailUpdatedAt.getTime()}`;
}
