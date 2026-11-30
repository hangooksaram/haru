"use client";

import Link from "next/link";

import { VIDEO_RENDERING_MESSAGE } from "@/features/video/constants";
import { useOrderVideo } from "@/features/video/hooks/useOrderVideo";

import { VideoDownloadButton } from "./VideoDownloadButton";
import { VideoFailureNotice } from "./VideoFailureNotice";

type Props = {
  orderId: string;
};

function MyVideosLink() {
  return (
    <Link href="/my-videos" className="text-sm underline underline-offset-4">
      내 영상에서 보기
    </Link>
  );
}

export function PaymentVideoStatus({ orderId }: Props) {
  const { data } = useOrderVideo(orderId);

  if (data?.videoStatus === "succeeded" && data.videoUrl) {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          src={data.videoUrl}
          controls
          className="aspect-3/4 w-full rounded-2xl"
        />
        <VideoDownloadButton videoUrl={data.videoUrl} />
        <MyVideosLink />
      </div>
    );
  }

  if (data?.videoStatus === "failed") {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-3">
        <p className="text-sm font-semibold">영상 제작 실패</p>
        <VideoFailureNotice errorMessage={data.errorMessage} />
        <MyVideosLink />
      </div>
    );
  }

  // 조회 전이거나 제작 요청 기록이 없어도 제작 중으로 보여준다.
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="text-muted-foreground text-sm">{VIDEO_RENDERING_MESSAGE}</p>
      <p className="text-muted-foreground text-sm">
        페이지를 닫아도 완료되면 내 영상에서 확인할 수 있어요
      </p>
    </div>
  );
}
