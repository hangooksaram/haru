function waitForEvent(
  video: HTMLVideoElement,
  event: "loadeddata" | "seeked",
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    video.addEventListener(event, () => resolve(), { once: true, signal });
    video.addEventListener("error", reject, { once: true, signal });
    signal.addEventListener("abort", reject, { once: true });
  });
}

// 영상을 canvas 수만큼 나눠 각 부분의 가운데 장면을 그린다. 화면에 재생 중인 영상과 별도의 요소로 이동한다.
export async function drawClipFrames(
  url: string,
  canvases: HTMLCanvasElement[],
  signal: AbortSignal,
): Promise<void> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;

  try {
    await waitForEvent(video, "loadeddata", signal);

    for (const [index, canvas] of canvases.entries()) {
      const seeked = waitForEvent(video, "seeked", signal);
      video.currentTime = ((index + 0.5) / canvases.length) * video.duration;
      await seeked;

      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      const frameWidth = (video.videoWidth / video.videoHeight) * canvas.height;
      const context = canvas.getContext("2d");
      // 긴 영상은 한 칸이 장면보다 넓으므로 같은 장면을 이어 붙인다.
      for (let x = 0; x < canvas.width; x += frameWidth) {
        context?.drawImage(video, x, 0, frameWidth, canvas.height);
      }
    }
  } catch (error) {
    // 장면 그림은 구간을 고르는 데 필수가 아니므로 실패해도 창은 그대로 쓴다.
    if (!signal.aborted) console.error("[drawClipFrames] failed", error);
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}
