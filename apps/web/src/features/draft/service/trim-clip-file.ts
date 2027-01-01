import "server-only";

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import ffmpegPath from "ffmpeg-static";

import {
  buildClipTrimArgs,
  TRIMMED_CLIP_FPS,
} from "@/features/draft/lib/buildClipTrimArgs";

const runFile = promisify(execFile);

// 라우트의 최대 실행 시간(5분) 안에 내려받기·업로드까지 끝나도록 자르기는 4분에서 멈춘다.
const FFMPEG_TIMEOUT_MS = 4 * 60 * 1000;

// 프레임 간격 때문에 생기는 오차는 허용한다.
const DURATION_TOLERANCE_SECONDS = 0.1;

type Params = {
  inputPath: string;
  outputPath: string;
  startTime: number;
  duration: number;
  ratio: number;
};

export async function trimClipFile(params: Params): Promise<void> {
  if (!ffmpegPath) throw new Error("이 환경에서 쓸 수 있는 ffmpeg가 없습니다.");

  const { stdout } = await runFile(ffmpegPath, buildClipTrimArgs(params), {
    timeout: FFMPEG_TIMEOUT_MS,
  });

  // 구간이 원본 끝을 넘으면 ffmpeg는 짧은 파일을 만들고 성공으로 끝낸다.
  const trimmedDuration = readTrimmedDuration(stdout);
  if (trimmedDuration < params.duration - DURATION_TOLERANCE_SECONDS) {
    throw new Error(
      `구간이 원본보다 깁니다: ${trimmedDuration}초 / ${params.duration}초`,
    );
  }
}

// ffmpeg -progress 출력의 마지막 frame(만든 프레임 수)으로 길이를 구한다. out_time은 실제보다 몇 프레임 짧게 나온다.
function readTrimmedDuration(progress: string): number {
  const frameCount = [...progress.matchAll(/^frame=(\d+)$/gm)].at(-1)?.[1];

  return frameCount ? Number(frameCount) / TRIMMED_CLIP_FPS : 0;
}
