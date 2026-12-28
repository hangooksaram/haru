"use client";

import Link from "next/link";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import type { HeroSlide } from "@/components/video-slides";
import { useHeroSlider } from "@/hooks/useHeroSlider";
import { CTA_BUTTON } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Props = {
  slides: HeroSlide[];
};

// 데스크톱(sm 이상)은 DesktopHeroVideo가 대체하므로 이 컴포넌트는 모바일에서만 렌더링된다.
export function VideoSlider({ slides }: Props) {
  const { videoRef, ...slider } = useHeroSlider(slides.length);
  const touchStartXRef = useRef(0);

  if (slides.length === 0) {
    return null;
  }

  const current = slides[slider.index];

  const dots = (
    <>
      {slides.map((slide, slideIndex) => (
        <button
          key={slide.href}
          type="button"
          aria-label={`영상 ${slideIndex + 1} 보기`}
          onClick={() => slider.setIndex(slideIndex)}
          className="flex h-11 items-center justify-center px-1"
        >
          <span
            className={cn(
              "block h-2.5 rounded-full transition-all",
              slideIndex === slider.index
                ? "bg-brand w-6"
                : "w-2.5 bg-white/60",
            )}
          />
        </button>
      ))}
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <div
        onTouchStart={(event) => {
          touchStartXRef.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          const dx = event.changedTouches[0].clientX - touchStartXRef.current;
          if (dx < -40) slider.goNext();
          else if (dx > 40) slider.goPrev();
        }}
        className="bg-ink relative aspect-video w-full overflow-hidden rounded-2xl text-white/70"
      >
        {/* 같은 영상 파일을 여러 슬라이드가 공유할 수 있어 key에 슬라이드 순서를 넣어 슬라이드마다 처음부터 재생한다. */}
        <video
          key={`${slider.index}-${current.videoSrc}`}
          ref={videoRef}
          src={current.videoSrc}
          autoPlay
          loop={slider.loop}
          muted={slider.muted}
          playsInline
          onEnded={slider.goNext}
          className="absolute inset-0 size-full object-cover"
        />

        <button
          type="button"
          aria-label={slider.muted ? "소리 켜기" : "소리 끄기"}
          aria-pressed={slider.muted}
          onClick={slider.toggleMuted}
          className="bg-ink/80 absolute top-2 left-2 flex size-11 items-center justify-center rounded-full"
        >
          {slider.muted ? (
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="white" />
              <path
                d="M16 9l5 6M21 9l-5 6"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="white" />
              <path
                d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>

        {/* 모바일에는 마우스 호버가 없어 일시정지 버튼으로만 자동 전환을 멈춘다. */}
        <button
          type="button"
          aria-label={slider.paused ? "자동 전환 재생" : "자동 전환 일시정지"}
          aria-pressed={slider.paused}
          onClick={slider.togglePaused}
          className="bg-ink/80 absolute top-2 right-2 flex size-11 items-center justify-center rounded-full"
        >
          {slider.paused ? (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 5l12 7-12 7z" fill="white" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="white" />
            </svg>
          )}
        </button>

        <button
          type="button"
          aria-label="이전 영상"
          onClick={slider.goPrev}
          className="bg-ink/80 absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M15 5l-7 7 7 7"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          aria-label="다음 영상"
          onClick={slider.goNext}
          className="bg-ink/80 absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 5l7 7-7 7"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="flex items-center justify-center">{dots}</div>
      <Button
        asChild
        variant="brand"
        size="lg"
        className={cn(CTA_BUTTON, "w-full")}
      >
        <Link href={current.href}>이 영상으로 제작하기</Link>
      </Button>
    </div>
  );
}
