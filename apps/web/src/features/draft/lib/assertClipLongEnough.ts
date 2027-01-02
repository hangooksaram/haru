import { MAX_CLIP_DURATION_SECONDS } from "@/features/draft/constants";
import { InvalidClipFileError } from "@/features/draft/errors";

// 프레임 간격 때문에 생기는 오차는 같은 길이로 본다. 서버도 같은 만큼 허용한다. (trim-clip-file)
const DURATION_TOLERANCE_SECONDS = 0.1;

// 정책: 자리 길이보다 짧은 영상은 거부하고, 필요한 길이를 안내한다.
export function assertClipLongEnough(
  duration: number,
  slotDuration: number,
): void {
  if (duration < slotDuration - DURATION_TOLERANCE_SECONDS) {
    throw new InvalidClipFileError(
      `영상 길이가 부족해요. ${slotDuration}초 이상의 영상을 올려 주세요.`,
    );
  }
}

// 정책: 50초를 넘는 영상은 거부한다.
export function assertClipNotTooLong(duration: number): void {
  if (duration > MAX_CLIP_DURATION_SECONDS + DURATION_TOLERANCE_SECONDS) {
    throw new InvalidClipFileError(
      `영상이 너무 길어요. ${MAX_CLIP_DURATION_SECONDS}초 이하의 영상을 올려 주세요.`,
    );
  }
}

// 정책: 자리와 길이가 같은 영상이면 구간 선택 창을 열지 않는다.
export function isClipLongerThanSlot(
  duration: number,
  slotDuration: number,
): boolean {
  return duration > slotDuration + DURATION_TOLERANCE_SECONDS;
}
