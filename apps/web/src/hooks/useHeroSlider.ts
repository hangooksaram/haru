import { useEffect, useRef, useState } from "react";

import {
  getNextSlideIndex,
  getPrevSlideIndex,
} from "@/components/video-slides";

// 랜딩 슬라이더(데스크톱·모바일) 공통 상태.
// 영상이 끝나면(onEnded) 다음 슬라이드로 넘긴다. 일시정지했거나 마우스를 올린 동안에는
// 영상을 반복 재생(loop)해 ended가 일어나지 않으므로 다음으로 넘어가지 않는다.
export function useHeroSlider(slideCount: number) {
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  return {
    index,
    setIndex,
    muted,
    toggleMuted: () => setMuted((value) => !value),
    paused,
    togglePaused: () => setPaused((value) => !value),
    setHovered,
    loop: paused || hovered,
    videoRef,
    goPrev: () => setIndex((current) => getPrevSlideIndex(current, slideCount)),
    goNext: () => setIndex((current) => getNextSlideIndex(current, slideCount)),
  };
}
