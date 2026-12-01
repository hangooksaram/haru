type RenderableSource = Record<string, unknown> & { duration: number };

// 템플릿 source를 snapshot_time 시점 한 장(jpg)을 뽑는 렌더용 source로 바꾼다.
// DB의 snapshot_time은 원본 그대로 두고, 영상 길이를 넘는 값은 여기서만 duration으로 제한한다.
export function buildThumbnailRenderSource(
  source: RenderableSource,
  snapshotTime: number,
): RenderableSource & { output_format: "jpg"; snapshot_time: number } {
  return {
    ...source,
    output_format: "jpg",
    snapshot_time: Math.min(snapshotTime, source.duration),
  };
}
