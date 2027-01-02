import { InvalidClipFileError } from "@/features/draft/errors";

// 영상 길이(초)를 읽는다. 이 브라우저가 재생하지 못하는 영상이면 에러를 던진다.
export async function readClipDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");

  try {
    return await new Promise<number>((resolve, reject) => {
      const rejectUnplayable = () =>
        reject(
          new InvalidClipFileError(
            "이 브라우저에서 재생할 수 없는 영상이에요. 다른 영상을 올리거나 mp4로 바꿔서 올려 주세요.",
          ),
        );

      video.preload = "metadata";
      video.muted = true;
      video.onerror = rejectUnplayable;
      // 화면을 재생하지 못하고 소리만 재생할 수 있으면 가로 크기가 0이다.
      video.onloadedmetadata = () =>
        video.videoWidth > 0 ? resolve(video.duration) : rejectUnplayable();
      video.src = url;
    });
  } finally {
    video.onerror = null;
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
