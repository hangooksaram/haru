"use client";

import { useEffect, useRef, useState } from "react";

import type { useDraftPreviewInstance } from "@/features/draft/hooks/useDraftPreviewInstance";
import type { ElementState } from "@creatomate/preview";

type PreviewInstance = Pick<
  ReturnType<typeof useDraftPreviewInstance>,
  "preview" | "duration" | "lastChangedElement"
>;

function getElementName(element: ElementState): string | undefined {
  const name = element.source.name;
  return typeof name === "string" ? name : undefined;
}

// 준비된 Preview의 재생을 제어한다. (요소 선택, 구간 다시보기, 전체 재생, 진행률)
export function useDraftPreviewControls({
  preview,
  duration,
  lastChangedElement,
}: PreviewInstance) {
  // 재생 구간 제한(playElementSegment)이 끝나야 할 시점. null이면 제한 없음.
  const segmentEndTimeRef = useRef<number | null>(null);
  const isPlayingAllRef = useRef(false);
  const activeElementNameRef = useRef<string | null>(null);
  const [activeElementName, setActiveElementNameState] = useState<
    string | null
  >(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  function setActiveElementName(name: string | null) {
    activeElementNameRef.current = name;
    setActiveElementNameState(name);
  }

  useEffect(() => {
    if (!preview) return;

    segmentEndTimeRef.current = null;

    preview.onPlay = () => {
      isPlayingAllRef.current = true;
      setIsPlayingAll(true);
    };
    preview.onPause = () => {
      isPlayingAllRef.current = false;
      setIsPlayingAll(false);
    };

    // 재생 위치 진행률을 추적하고, 구간 재생 제한과 전체 재생 중 현재 요소 추적을 함께 처리한다.
    preview.onTimeChange = (time) => {
      setPlaybackProgress(duration > 0 ? time / duration : 0);

      const endTime = segmentEndTimeRef.current;
      if (endTime !== null && time >= endTime) {
        segmentEndTimeRef.current = null;
        preview.pause();
      }

      if (isPlayingAllRef.current) {
        const current = preview.getElements().find((element) => {
          const name = getElementName(element);
          return (
            name !== undefined &&
            time >= element.globalTime &&
            time < element.globalTime + element.duration
          );
        });
        const name = current ? getElementName(current) : undefined;
        if (name && name !== activeElementNameRef.current) {
          setActiveElementName(name);
        }
      }
    };

    return () => {
      preview.onPlay = undefined;
      preview.onPause = undefined;
      preview.onTimeChange = undefined;
    };
  }, [preview, duration]);

  // 요소명의 시작 프레임으로 이동해 멈춘다. 재생하지 않는다.
  function seekToElementStart(name: string) {
    if (!preview) return;

    const element = preview.findElement(
      (candidate) => getElementName(candidate) === name,
    );
    if (!element) return;

    segmentEndTimeRef.current = null;
    preview.pause();
    preview.setTime(element.globalTime + 1);
  }

  // 요소명의 구간(globalTime ~ globalTime + duration)만 재생하고 끝나면 멈춘다.
  function playElementSegment(name: string) {
    if (!preview) return;

    const element = preview.findElement(
      (candidate) => getElementName(candidate) === name,
    );
    if (!element) return;

    segmentEndTimeRef.current = element.globalTime + element.duration;
    preview.setTime(element.globalTime + 1);
    preview.play();
  }

  // 채워도 자동 재생하지 않는다. 반영 후 해당 요소의 프레임에서 멈춘 채로 둔다.
  useEffect(() => {
    if (!lastChangedElement) return;
    setActiveElementName(lastChangedElement.name);
    seekToElementStart(lastChangedElement.name);
  }, [lastChangedElement]);

  // 요소를 선택하면 해당 위치에서 멈춘다. 재생하지 않는다.
  function selectElement(name: string) {
    if (!preview) return;
    seekToElementStart(name);
    setActiveElementName(name);
  }

  function replay() {
    if (activeElementName) playElementSegment(activeElementName);
  }

  // 영상 전체를 재생/일시정지한다.
  function toggleAll() {
    if (!preview) return;

    if (isPlayingAll) {
      preview.pause();
    } else {
      segmentEndTimeRef.current = null;
      preview.play();
    }
  }

  return {
    activeElementName,
    selectElement,
    replay,
    isPlayingAll,
    toggleAll,
    playbackProgress,
  };
}
