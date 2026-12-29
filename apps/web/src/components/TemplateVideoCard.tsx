"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import type { Template } from "@/features/template/types";

function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

type Props = {
  template: Template;
  videoSrc: string;
  // 길이·사진 수 줄. 랜딩 영상 리스트는 썸네일·제목·한 줄 소개·가격만 보여주므로 끈다.
  showSpecs?: boolean;
};

const PREVIEW_PLAYBACK_RATE = 8;

// 영상 둘러보기 리스트의 영상 카드. 템플릿 고르기 화면 등 다른 곳에서도 재사용한다.
export function TemplateVideoCard({
  template,
  videoSrc,
  showSpecs = true,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);
  // 영상이 실제로 재생 중일 때만 썸네일을 가린다. 로딩 중에는 썸네일을 유지해 빈 화면이 보이지 않게 한다.
  const [isPlaying, setIsPlaying] = useState(false);

  function handlePreviewStart() {
    const video = videoRef.current;
    if (!video) return;
    // 썸네일이 있으면 처음으로 되감기를 재생 직전에 한다. 썸네일이 덮고 있을 때라 되감는 장면이 보이지 않는다.
    if (template.thumbnailUrl) video.currentTime = 0;
    video.playbackRate = PREVIEW_PLAYBACK_RATE;
    playPromiseRef.current = video.play().catch(() => {});
  }

  function handlePreviewEnd() {
    const video = videoRef.current;
    if (!video) return;
    void Promise.resolve(playPromiseRef.current).then(() => {
      video.pause();
      // 썸네일이 페이드인하는 동안 되감으면 화면이 튀어 보이므로, 썸네일이 없을 때만 바로 되감는다.
      if (!template.thumbnailUrl) video.currentTime = 0;
    });
  }

  return (
    <Link
      href={`/draft/${template.id}`}
      className="group flex flex-col gap-3"
      onMouseEnter={handlePreviewStart}
      onMouseLeave={handlePreviewEnd}
      onFocus={handlePreviewStart}
      onBlur={handlePreviewEnd}
    >
      <div className="bg-ink relative aspect-video overflow-hidden rounded-2xl">
        <video
          ref={videoRef}
          src={videoSrc}
          muted
          loop
          playsInline
          preload="metadata"
          onPlaying={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="size-full object-cover"
        />
        {template.thumbnailUrl && (
          // 미리보기가 끝나면(일시정지) 썸네일을 다시 보여준다. 썸네일 ↔ 미리보기는 페이드로 전환한다.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={template.thumbnailUrl}
            alt=""
            className={cn(
              "pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
              isPlaying ? "opacity-0" : "opacity-100",
            )}
          />
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{template.name}</span>
        {template.summary?.ko && (
          <span className="text-muted-foreground text-xs">
            {template.summary.ko}
          </span>
        )}
        {showSpecs && (
          <span className="text-muted-foreground text-xs">
            {formatDuration(template.duration)} · 사진 {template.photoCount}장
          </span>
        )}
        {template.price !== null && (
          <span className="text-foreground text-sm">
            {template.price.toLocaleString("ko-KR")}원
          </span>
        )}
      </div>
    </Link>
  );
}
