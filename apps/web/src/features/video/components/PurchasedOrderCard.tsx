"use client";

import { useState } from "react";

import { VIDEO_RENDERING_MESSAGE } from "@/features/video/constants";
import { formatVideoDate } from "@/features/video/lib/formatVideoDate";

import { VideoDownloadButton } from "./VideoDownloadButton";
import { VideoFailureNotice } from "./VideoFailureNotice";
import { VideoThumbnail } from "./VideoThumbnail";

import type { PurchasedOrderVideo } from "@/features/video/types";

// 제작 요청 기록이 없는(null) 주문도 제작 중으로 보여준다.
function getVideoStatusLabel(
  videoStatus: PurchasedOrderVideo["videoStatus"],
): string {
  if (videoStatus === "failed") return "영상 제작 실패";
  return VIDEO_RENDERING_MESSAGE;
}

type Props = {
  order: PurchasedOrderVideo;
};

export function PurchasedOrderCard({ order }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoUrl = order.videoStatus === "succeeded" ? order.videoUrl : null;

  return (
    <div className="flex flex-col gap-2.5">
      {videoUrl && isPlaying ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          src={videoUrl}
          controls
          autoPlay
          className="aspect-3/4 rounded-2xl"
        />
      ) : (
        <button
          type="button"
          disabled={!videoUrl}
          onClick={() => setIsPlaying(true)}
          className="text-left disabled:cursor-not-allowed"
        >
          <VideoThumbnail
            templateId={order.templateId}
            thumbnailUrl={order.templateThumbnailUrl}
          >
            {!videoUrl && (
              <span className="bg-background/85 text-foreground m-3.5 rounded-full px-2.5 py-1 text-xs font-medium">
                {getVideoStatusLabel(order.videoStatus)}
              </span>
            )}
          </VideoThumbnail>
        </button>
      )}
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{order.templateName}</span>
        <span className="text-muted-foreground text-xs">
          {formatVideoDate(order.purchasedAt)}
        </span>
      </div>
      {order.videoStatus === "failed" && (
        <VideoFailureNotice errorMessage={order.errorMessage} />
      )}
      {videoUrl && <VideoDownloadButton videoUrl={videoUrl} />}
    </div>
  );
}
