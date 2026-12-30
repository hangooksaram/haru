import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// @hyperframes/player와 같은 버전을 쓴다.
const HYPERFRAMES_CLI = "hyperframes@0.10.58";

/** 이 컴퓨터에서 HyperFrames 명령을 실행하고 출력을 돌려준다. */
export async function runHyperframes(args: string[], signal?: AbortSignal) {
  const { stdout } = await execFileAsync(
    "npx",
    ["--yes", HYPERFRAMES_CLI, ...args],
    {
      signal,
      maxBuffer: 50 * 1024 * 1024,
      env: { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" },
    },
  );
  return stdout;
}
