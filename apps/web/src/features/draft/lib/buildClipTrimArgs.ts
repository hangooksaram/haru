export const TRIMMED_CLIP_FPS = 30;

type Params = {
  inputPath: string;
  outputPath: string;
  startTime: number;
  duration: number;
  // 클립 자리의 비율(가로÷세로)
  ratio: number;
};

// 클립에서 구간만 잘라 소리 없는 H.264 mp4로 만드는 ffmpeg 인자
export function buildClipTrimArgs({
  inputPath,
  outputPath,
  startTime,
  duration,
  ratio,
}: Params): string[] {
  return [
    "-hide_banner",
    "-loglevel",
    "error",
    // 유저가 올린 파일이므로 mp4·mov로만 읽고, 파일 안에 적힌 외부 주소는 열지 않는다.
    ...["-protocol_whitelist", "file", "-f", "mov"],
    ...["-ss", String(startTime), "-t", String(duration), "-i", inputPath],
    ...["-map", "0:v:0", "-an"],
    // 정책: 비율이 자리와 다르면 가운데 부분만 쓴다. crop은 위치를 정하지 않으면 가운데를 자른다.
    // 긴 변이 1920px을 넘으면 줄인다. H.264는 가로·세로가 짝수여야 한다.
    "-vf",
    `crop=w='min(iw,ih*${ratio})':h='min(ih,iw/${ratio})',scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2`,
    ...["-c:v", "libx264", "-preset", "veryfast", "-crf", "20"],
    // 제작할 때 프레임 단위로 이동하므로 1초마다 키프레임을 둔다.
    ...["-pix_fmt", "yuv420p", "-r", String(TRIMMED_CLIP_FPS)],
    ...["-g", String(TRIMMED_CLIP_FPS)],
    ...["-movflags", "+faststart"],
    // 결과 길이를 확인할 수 있게 진행 상황을 표준 출력으로 받는다.
    ...["-progress", "pipe:1", "-y", outputPath],
  ];
}
