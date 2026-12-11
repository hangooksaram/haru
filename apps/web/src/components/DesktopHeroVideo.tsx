"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { HeroSlide } from "@/components/video-slides";
import { getPlaceholderBgClass } from "@/features/template/lib/getPlaceholderBgClass";
import {
  getBelowHeroScrollTop,
  useHeroScrollJump,
} from "@/hooks/useHeroScrollJump";
import { CONTAINER_INSET_LEFT, CONTAINER_INSET_RIGHT } from "@/lib/layout";
import { HERO_TITLE } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Props = {
  slides: HeroSlide[];
};

const EMPHASIS_TEXT = "무제한 무료";

const AUTO_ADVANCE_MS = 7000;

// 모바일은 HeroSection + VideoSlider가 대체하므로 이 컴포넌트는 데스크톱(sm 이상)에서만 보인다.
// 루트 요소의 home-hero-video 클래스는 SiteHeader가 :has()로 감지해 투명 헤더로 전환하는 마커다.
export function DesktopHeroVideo({ slides }: Props) {
  const [idx, setIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);

  useHeroScrollJump(heroRef);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  const goPrev = () =>
    setIdx((current) => (current + slides.length - 1) % slides.length);
  const goNext = () => setIdx((current) => (current + 1) % slides.length);

  const scrollToList = () => {
    if (!heroRef.current) {
      return;
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: getBelowHeroScrollTop(heroRef.current),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  if (slides.length === 0) {
    return null;
  }

  const current = slides[idx];

  return (
    <div
      ref={heroRef}
      className="home-hero-video bg-ink relative -mt-16 hidden h-svh w-full overflow-hidden text-white/70 sm:block"
    >
      {/* 등장 애니메이션의 키프레임·지연 값은 디자인 시스템 허용 예외(3)다.
          지연은 클래스로 주므로 animation 축약형 대신 개별 속성을 써서 지연을 덮어쓰지 않는다.
          진행 바 애니메이션이 끝나면(onAnimationEnd) 다음 슬라이드로 넘긴다. 히어로에 마우스를 올리면 멈추고,
          동작 줄이기 설정에서는 애니메이션이 없어 자동으로 넘어가지 않는다. */}
      <style>{`
        .hero-vid-word{display:inline-block;animation-name:hero-vid-rise;animation-duration:.8s;animation-timing-function:cubic-bezier(.2,.8,.2,1);animation-fill-mode:both}
        @keyframes hero-vid-rise{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
        .hero-vid-progress{animation:hero-vid-progress ${AUTO_ADVANCE_MS}ms linear forwards}
        .home-hero-video:hover .hero-vid-progress{animation-play-state:paused}
        @keyframes hero-vid-progress{from{width:0}to{width:100%}}
        @media (prefers-reduced-motion: reduce){.hero-vid-word,.hero-vid-progress{animation:none !important}}
      `}</style>

      <video
        key={current.videoSrc}
        ref={videoRef}
        src={current.videoSrc}
        autoPlay
        loop
        muted={muted}
        playsInline
        className="absolute inset-0 size-full object-cover"
      />
      <div className="from-ink/80 via-ink/40 absolute inset-0 bg-linear-to-r via-45% to-transparent to-70%" />
      <div className="from-ink/70 absolute inset-0 bg-linear-to-t to-transparent to-40%" />

      <div className="relative mx-auto h-full max-w-7xl">
        <div className={cn("absolute top-22 max-w-160", CONTAINER_INSET_LEFT)}>
          <h1 className={cn(HERO_TITLE, "m-0 text-white")}>
            <span className="hero-vid-word [animation-delay:.05s]">
              영상 시안 제작,
            </span>
            <br />
            {/* 글자가 하나씩 올라온 뒤 붓 밑줄이 그어지고, 이후 글자 속으로 빛이 지나간다.
                등장 중인 글자는 키프레임에서 흰색을 직접 칠하고, 끝나면 부모의 스윕 그라데이션(bg-clip-text)이 보인다.
                스윕 그라데이션·순차 지연·SVG 좌표는 디자인 시스템 허용 예외(3, 5)다. */}
            <span className="relative mt-1.5 inline-block">
              <span className="sr-only">{EMPHASIS_TEXT}</span>
              <span
                aria-hidden="true"
                className="animate-[pay-text-sweep_3.2s_cubic-bezier(0.4,0,0.2,1)_1.4s_infinite] bg-[linear-gradient(100deg,white_38%,rgb(255_255_255/0.35)_50%,white_62%)] bg-size-[250%_100%] bg-clip-text text-transparent"
              >
                {Array.from(EMPHASIS_TEXT).map((char, charIndex) => (
                  <span
                    key={charIndex}
                    className="inline-block animate-[hero-letter-in_700ms_cubic-bezier(0.2,0.8,0.2,1)_backwards] whitespace-pre"
                    style={{ animationDelay: `${0.3 + charIndex * 0.06}s` }}
                  >
                    {char}
                  </span>
                ))}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-3 w-full overflow-visible"
              >
                <path
                  d="M3 8 C 50 3, 120 2, 197 6"
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                  className="animate-[hero-underline-draw_900ms_cubic-bezier(0.2,0.8,0.2,1)_0.75s_backwards] fill-none stroke-white [stroke-dasharray:1_2] stroke-4 [stroke-linecap:round]"
                />
              </svg>
            </span>
          </h1>
          <p className="hero-vid-word mt-4 text-lg font-normal text-white/90 [animation-delay:.6s]">
            마음에 들면 그때 주문하세요
          </p>

          {/* hero-vid-word가 inline-block이라 위 문단 옆에 붙지 않도록 블록 래퍼로 새 줄에서 시작시킨다. */}
          <div className="mt-8">
            <div className="hero-vid-word [animation-delay:.8s]">
              <div className="flex flex-col items-start gap-3">
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    asChild
                    variant="brand"
                    size="lg"
                    className="h-12 rounded-xl px-6 text-base font-bold"
                  >
                    <Link href={current.href}>이 영상으로 제작하기</Link>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={scrollToList}
                    className="h-12 rounded-xl bg-white/12 px-6 text-base font-bold text-white ring-1 ring-white/30 ring-inset hover:bg-white/20 hover:text-white"
                  >
                    다른 템플릿 둘러보기 ↓
                  </Button>
                </div>
                <span className="text-[13px] text-white/60">
                  시안은 몇 번을 만들어도 무료예요
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "bg-ink/70 absolute top-22 flex gap-2 rounded-2xl p-2",
            CONTAINER_INSET_RIGHT,
          )}
        >
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.href}
              type="button"
              aria-label={`${slide.title} 보기`}
              aria-current={slideIndex === idx}
              onClick={() => setIdx(slideIndex)}
              className={cn(
                "relative aspect-3/4 w-14 overflow-hidden rounded-lg transition-opacity",
                getPlaceholderBgClass(slide.templateId),
                slideIndex === idx
                  ? "opacity-100 ring-2 ring-white"
                  : "opacity-55 hover:opacity-85",
              )}
            >
              {slide.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.thumbnailUrl}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              )}
              {slideIndex === idx && (
                <span
                  key={idx}
                  onAnimationEnd={goNext}
                  className="hero-vid-progress bg-brand absolute bottom-0 left-0 h-1"
                />
              )}
            </button>
          ))}
        </div>

        <div
          className={cn(
            "absolute bottom-14 flex items-center gap-3",
            CONTAINER_INSET_RIGHT,
          )}
        >
          <button
            type="button"
            aria-label={muted ? "소리 켜기" : "소리 끄기"}
            aria-pressed={muted}
            onClick={() => setMuted((value) => !value)}
            className="bg-ink/80 flex size-12 items-center justify-center rounded-full"
          >
            {muted ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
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
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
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
          <button
            type="button"
            aria-label="이전 영상"
            onClick={goPrev}
            className="bg-ink/80 flex size-12 items-center justify-center rounded-full"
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
            onClick={goNext}
            className="bg-ink/80 flex size-12 items-center justify-center rounded-full"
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
      </div>
    </div>
  );
}
