"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { VIDEO_RENDERING_MESSAGE } from "@/features/video/constants";
import { useOrderVideo } from "@/features/video/hooks/useOrderVideo";

import { VideoDownloadButton } from "./VideoDownloadButton";
import { VideoFailureNotice } from "./VideoFailureNotice";

import type { ReactNode } from "react";

type Props = {
  orderId: string;
};

// 영상과 같은 3:4 자리를 미리 잡아 두어 영상이 나올 때 화면이 밀리지 않게 한다.
function VideoFrame({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted flex aspect-3/4 w-full flex-col items-center justify-center gap-3 rounded-2xl p-6 text-center">
      {children}
    </div>
  );
}

function MyVideosButton({ variant }: { variant: "default" | "outline" }) {
  return (
    <Button asChild size="lg" variant={variant}>
      <Link href="/my-videos">내 영상 보기</Link>
    </Button>
  );
}

function HomeButton() {
  return (
    <Button asChild size="lg" variant="outline">
      <Link href="/">홈으로</Link>
    </Button>
  );
}

export function PaymentVideoStatus({ orderId }: Props) {
  const { data } = useOrderVideo(orderId);

  if (data?.videoStatus === "succeeded" && data.videoUrl) {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video
          src={data.videoUrl}
          controls
          className="aspect-3/4 w-full rounded-2xl"
        />
        <div className="flex gap-2">
          <VideoDownloadButton
            videoUrl={data.videoUrl}
            variant="default"
            size="lg"
          />
          <MyVideosButton variant="outline" />
        </div>
        <Link
          href="/"
          className="text-muted-foreground text-sm underline underline-offset-4"
        >
          홈으로
        </Link>
      </div>
    );
  }

  if (data?.videoStatus === "failed") {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <VideoFrame>
          <CircleAlert aria-hidden="true" className="text-destructive size-8" />
          <p className="text-sm font-semibold">영상 제작 실패</p>
          <VideoFailureNotice errorMessage={data.errorMessage} />
        </VideoFrame>
        <div className="flex gap-2">
          <HomeButton />
          <MyVideosButton variant="default" />
        </div>
      </div>
    );
  }

  // 조회 전이거나 제작 요청 기록이 없어도 제작 중으로 보여준다.
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <VideoFrame>
        <LoaderCircle
          aria-hidden="true"
          className="text-muted-foreground size-8 animate-spin"
        />
        <p className="text-sm font-semibold">{VIDEO_RENDERING_MESSAGE}</p>
        <p className="text-muted-foreground text-sm">
          페이지를 닫아도 완료되면 내 영상에서 확인할 수 있어요
        </p>
      </VideoFrame>
      <div className="flex gap-2">
        <HomeButton />
        <MyVideosButton variant="default" />
      </div>
    </div>
  );
}
