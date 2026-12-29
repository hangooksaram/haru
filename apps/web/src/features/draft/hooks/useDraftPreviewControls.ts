"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import type { useDraftPreviewInstance } from "@/features/draft/hooks/useDraftPreviewInstance";
import type { ElementState, Preview } from "@creatomate/preview";

type PreviewInstance = Pick<
  ReturnType<typeof useDraftPreviewInstance>,
  "preview" | "duration" | "lastChangedElement"
>;

function getElementName(element: ElementState): string | undefined {
  const name = element.source.name;
  return typeof name === "string" ? name : undefined;
}

type PlaybackHandlers = {
  onPlay: () => void;
  onPause: () => void;
  onTimeChange: (time: number) => void;
};

// 재생 콜백을 연결하고, 연결을 해제하는 함수를 돌려준다.
function subscribePlayback(preview: Preview, handlers: PlaybackHandlers) {
  preview.onPlay = handlers.onPlay;
  preview.onPause = handlers.onPause;
  preview.onTimeChange = handlers.onTimeChange;

  return () => {
    preview.onPlay = undefined;
    preview.onPause = undefined;
    preview.onTimeChange = undefined;
  };
}

// 준비된 Preview의 재생을 제어한다. (요소 선택, 구간 다시보기, 전체 재생, 진행률)
export function useDraftPreviewControls({
  preview,
  duration,
  lastChangedElement,
}: PreviewInstance) {
  // 재생 구간 제한(playElementSegment)이 끝나야 할 시점. null이면 제한 없음.
  const segmentEndTimeRef = useRef<number | null>(null);
  const activeElementNameRef = useRef<string | null>(null);
  const [activeElementName, setActiveElementName] = useState<string | null>(
    null,
  );
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [handledChange, setHandledChange] =
    useState<PreviewInstance["lastChangedElement"]>(null);

  // 반영으로 요소가 바뀌면 그 요소를 선택 상태로 만든다. 위치 이동은 아래 effect가 맡는다.
  if (lastChangedElement !== handledChange) {
    setHandledChange(lastChangedElement);
    if (lastChangedElement) setActiveElementName(lastChangedElement.name);
  }

  // 요소명의 시작 프레임으로 이동해 멈춘다. 재생하지 않는다.
  const seekToElementStart = useCallback(
    (name: string) => {
      if (!preview) return;

      const element = preview.findElement(
        (candidate) => getElementName(candidate) === name,
      );
      if (!element) return;

      segmentEndTimeRef.current = null;
      void preview.pause();
      void preview.setTime(element.globalTime + 1);
    },
    [preview],
  );

  useEffect(() => {
    if (!preview) return;

    segmentEndTimeRef.current = null;

    const unsubscribe = subscribePlayback(preview, {
      onPlay: () => setIsPlayingAll(true),
      onPause: () => setIsPlayingAll(false),
      // 재생 위치 진행률을 추적하고 구간 재생 제한을 처리한다.
      // 전체 재생 중에도 선택 요소는 바꾸지 않는다. (입력 폼의 선택 표시를 고정)
      onTimeChange: (time) => {
        setPlaybackProgress(duration > 0 ? time / duration : 0);

        const endTime = segmentEndTimeRef.current;
        if (endTime !== null && time >= endTime) {
          segmentEndTimeRef.current = null;
          void preview.pause();
        }
      },
    });

    // 미리보기가 준비되기 전에 선택한 요소가 있으면 그 위치로 이동한다.
    if (activeElementNameRef.current) {
      seekToElementStart(activeElementNameRef.current);
    }

    return unsubscribe;
  }, [preview, duration, seekToElementStart]);

  // 요소명의 구간(globalTime ~ globalTime + duration)만 재생하고 끝나면 멈춘다.
  function playElementSegment(name: string) {
    if (!preview) return;

    const element = preview.findElement(
      (candidate) => getElementName(candidate) === name,
    );
    if (!element) return;

    segmentEndTimeRef.current = element.globalTime + element.duration;
    void preview.setTime(element.globalTime + 1);
    void preview.play();
  }

  // 채워도 자동 재생하지 않는다. 반영 후 해당 요소의 프레임에서 멈춘 채로 둔다.
  // 미리보기가 다시 만들어질 때가 아니라 요소가 바뀔 때만 이동해야 하므로 effect event로 부른다.
  const seekToChangedElement = useEffectEvent(seekToElementStart);
  useEffect(() => {
    if (!lastChangedElement) return;
    activeElementNameRef.current = lastChangedElement.name;
    seekToChangedElement(lastChangedElement.name);
  }, [lastChangedElement]);

  // 요소를 선택하면 해당 위치에서 멈춘다. 재생하지 않는다.
  // 미리보기가 아직 준비되지 않았어도 선택은 유지하고, 준비되면 그 위치로 이동한다.
  const selectElement = useCallback(
    (name: string) => {
      activeElementNameRef.current = name;
      setActiveElementName(name);
      seekToElementStart(name);
    },
    [seekToElementStart],
  );

  function replay() {
    if (activeElementName) playElementSegment(activeElementName);
  }

  // 영상 전체를 재생/일시정지한다.
  function toggleAll() {
    if (!preview) return;

    if (isPlayingAll) {
      void preview.pause();
    } else {
      segmentEndTimeRef.current = null;
      void preview.play();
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
