import { getCreatomateRender } from "@/lib/creatomate";

export const RENDER_WAIT_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 2_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 웹훅 없이 렌더 상태를 폴링해 결과 파일 URL을 돌려준다. 실패하거나 제한 시간을 넘기면 throw한다.
export async function waitForCreatomateRender(
  renderId: string,
): Promise<string> {
  const deadline = Date.now() + RENDER_WAIT_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const render = await getCreatomateRender(renderId);

    if (render.status === "succeeded" && render.url) return render.url;
    if (render.status === "failed") {
      throw new Error(`렌더 실패: ${render.error_message ?? "사유 없음"}`);
    }

    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error(
    `렌더 대기 시간 초과 (${RENDER_WAIT_TIMEOUT_MS / 1000}초): ${renderId}`,
  );
}
