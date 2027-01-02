"use client";

import { useEffect, useRef } from "react";

import { drawClipFrames } from "@/features/draft/lib/drawClipFrames";
import { formatClipTime } from "@/features/draft/lib/formatClipTime";

import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";

// 선택 틀이 이보다 좁으면 잡기 어려우므로, 긴 영상은 장면 줄을 늘려 좌우로 스크롤하게 한다.
const MIN_SELECTION_WIDTH_PX = 72;
const FRAME_WIDTH_PX = 64;
const MIN_FRAME_COUNT = 10;
const MAX_FRAME_COUNT = 40;
const KEYBOARD_STEP_SECONDS = 0.1;

type Props = {
  url: string;
  clipDuration: number;
  slotDuration: number;
  startTime: number;
  onChange: (startTime: number) => void;
};

// 영상 전체의 장면 줄과, 너비가 자리 길이로 고정된 선택 틀. 유저는 틀의 위치만 옮긴다.
export function ClipSegmentTrack({
  url,
  clipDuration,
  slotDuration,
  startTime,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerX: number; startTime: number } | null>(null);
  const minTrackWidth = (clipDuration / slotDuration) * MIN_SELECTION_WIDTH_PX;
  const frameCount = Math.min(
    MAX_FRAME_COUNT,
    Math.max(MIN_FRAME_COUNT, Math.ceil(minTrackWidth / FRAME_WIDTH_PX)),
  );

  useEffect(() => {
    const controller = new AbortController();
    const canvases = trackRef.current?.querySelectorAll("canvas") ?? [];
    void drawClipFrames(url, [...canvases], controller.signal);

    return () => controller.abort();
  }, [url, frameCount]);

  // 구간을 다시 고를 때 이전에 고른 틀이 보이는 곳에서 시작한다.
  useEffect(() => {
    selectionRef.current?.scrollIntoView?.({
      inline: "center",
      block: "nearest",
    });
  }, []);

  function toSeconds(pixels: number): number {
    const trackWidth = trackRef.current?.getBoundingClientRect().width;

    return trackWidth ? (pixels / trackWidth) * clipDuration : 0;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerX: event.clientX, startTime };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;

    const { pointerX, startTime: initialStartTime } = dragRef.current;
    onChange(initialStartTime + toSeconds(event.clientX - pointerX));
  }

  function handlePointerEnd() {
    dragRef.current = null;
  }

  // 틀 바깥을 누르면 누른 곳이 가운데가 되게 틀을 옮긴다. 긴 영상을 스크롤한 뒤 틀을 가져올 때 쓴다.
  function handleTrackClick(event: MouseEvent<HTMLDivElement>) {
    if (selectionRef.current?.contains(event.target as Node)) return;

    const { left } = event.currentTarget.getBoundingClientRect();
    onChange(toSeconds(event.clientX - left) - slotDuration / 2);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") onChange(startTime - KEYBOARD_STEP_SECONDS);
    else if (event.key === "ArrowRight") {
      onChange(startTime + KEYBOARD_STEP_SECONDS);
    } else return;

    event.preventDefault();
  }

  // 틀과 장면 줄의 크기·위치는 영상 길이로 계산한 값이라 인라인 style로 준다. (디자인 시스템 허용 예외 4)
  return (
    <div className="overflow-x-auto rounded-lg">
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        style={{ minWidth: minTrackWidth }}
        className="bg-muted relative flex h-14 w-full cursor-pointer overflow-hidden rounded-lg"
      >
        {Array.from({ length: frameCount }).map((_, index) => (
          <canvas key={index} className="h-full min-w-0 flex-1" />
        ))}
        <div
          ref={selectionRef}
          role="slider"
          tabIndex={0}
          aria-label="구간 위치"
          aria-valuemin={0}
          aria-valuemax={Math.max(0, clipDuration - slotDuration)}
          aria-valuenow={startTime}
          aria-valuetext={`${formatClipTime(startTime)}부터 ${formatClipTime(startTime + slotDuration)}까지`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          style={{
            left: `${(startTime / clipDuration) * 100}%`,
            width: `${(slotDuration / clipDuration) * 100}%`,
          }}
          // 틀 바깥의 장면은 그림자로 어둡게 덮는다. touch-none이어야 손가락으로 끌 때 화면이 스크롤되지 않는다.
          className="absolute inset-y-0 cursor-grab touch-none rounded-lg border-3 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] outline-none focus-visible:border-white/80 active:cursor-grabbing"
        />
      </div>
    </div>
  );
}
