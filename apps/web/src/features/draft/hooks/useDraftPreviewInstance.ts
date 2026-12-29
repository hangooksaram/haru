"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Preview } from "@creatomate/preview";

import { buildPreviewModifications } from "@/features/draft/lib/buildPreviewModifications";

import type { DraftPhoto, DraftSavedText } from "@/features/draft/types";

type Options = {
  templateId: string;
  photos: DraftPhoto[];
  texts: DraftSavedText[];
  autoplay?: boolean;
};

// 반영으로 바뀐 요소. 같은 요소가 연달아 바뀌어도 감지되도록 매번 새 객체로 만든다.
type ChangedElement = { name: string };

// 한 번에 정확히 하나의 요소만 바뀌었을 때만 그 요소를 알린다.
// (초기 복원처럼 여러 요소가 동시에 바뀌는 경우는 정책에 정의되어 있지 않다)
function findSingleChangedKey(
  prev: Record<string, string>,
  next: Record<string, string>,
): string | null {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  let changedKey: string | null = null;
  let changedCount = 0;

  for (const key of keys) {
    if (prev[key] !== next[key]) {
      changedKey = key;
      changedCount += 1;
    }
  }

  return changedCount === 1 ? changedKey : null;
}

// Preview 인스턴스를 만들고 템플릿·사진·텍스트를 반영한다. 재생 제어는 useDraftPreviewControls이 맡는다.
export function useDraftPreviewInstance({
  templateId,
  photos,
  texts,
  autoplay = false,
}: Options) {
  const [containerNode, setContainerNode] = useState<HTMLDivElement | null>(
    null,
  );
  const containerRef = useCallback((node: HTMLDivElement | null) => {
    setContainerNode(node);
  }, []);
  const previewRef = useRef<Preview | null>(null);
  const isReadyRef = useRef(false);
  const prevModificationsRef = useRef<Record<string, string>>({});
  // 템플릿 로드와 초기 반영이 끝난 인스턴스. 준비 전에는 null.
  const [preview, setPreview] = useState<Preview | null>(null);
  const [duration, setDuration] = useState(0);
  const [lastChangedElement, setLastChangedElement] =
    useState<ChangedElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latestRef = useRef({ photos, texts, autoplay });
  useLayoutEffect(() => {
    latestRef.current = { photos, texts, autoplay };
  });

  // templateId가 바뀌거나 container가 마운트될 때만 Preview를 새로 만든다.
  // photos/texts 변경은 아래 두 번째 effect에서 setModifications만 호출해 반영한다.
  useEffect(() => {
    if (!containerNode) return;

    const instance = new Preview(
      containerNode,
      "player",
      process.env.NEXT_PUBLIC_CREATOMATE_PUBLIC_TOKEN!,
    );
    previewRef.current = instance;

    let isCancelled = false;

    instance.onLoad = () => setIsBuffering(true);
    instance.onLoadComplete = () => setIsBuffering(false);

    instance.onReady = async () => {
      try {
        await instance.loadTemplate(templateId);
        if (isCancelled) return;

        const current = latestRef.current;
        const initialModifications = buildPreviewModifications(
          current.photos,
          current.texts,
        );
        await instance.setModifications(initialModifications);
        prevModificationsRef.current = initialModifications;

        if (isCancelled) return;
        isReadyRef.current = true;

        // 초기 반영을 기다리는 동안 바뀐 사진·텍스트는 아래 effect가 건너뛰었으므로 여기서 다시 반영한다.
        const latest = latestRef.current;
        if (
          latest.photos !== current.photos ||
          latest.texts !== current.texts
        ) {
          const latestModifications = buildPreviewModifications(
            latest.photos,
            latest.texts,
          );
          prevModificationsRef.current = latestModifications;
          await instance.setModifications(latestModifications);
          if (isCancelled) return;
        }

        setDuration(instance.state?.duration ?? 0);
        setPreview(instance);
        setIsLoading(false);
        if (current.autoplay) await instance.play();
      } catch {
        if (!isCancelled) {
          setIsLoading(false);
          setError("미리보기를 불러오지 못했습니다.");
        }
      }
    };

    return () => {
      isCancelled = true;
      isReadyRef.current = false;
      previewRef.current = null;
      setPreview(null);
      // 다음 인스턴스가 로딩 상태에서 시작하도록 되돌린다.
      setIsLoading(true);
      setIsBuffering(false);
      setError(null);
      instance.onTimeChange = undefined;
      instance.dispose();
    };
  }, [templateId, containerNode]);

  useEffect(() => {
    const instance = previewRef.current;
    if (!instance || !isReadyRef.current) return;

    let isCancelled = false;
    const nextModifications = buildPreviewModifications(photos, texts);
    const changedName = findSingleChangedKey(
      prevModificationsRef.current,
      nextModifications,
    );
    prevModificationsRef.current = nextModifications;

    instance
      .setModifications(nextModifications)
      .then(() => {
        if (isCancelled || !changedName) return;
        setLastChangedElement({ name: changedName });
      })
      .catch(() => {
        if (!isCancelled) setError("미리보기를 갱신하지 못했습니다.");
      });

    return () => {
      isCancelled = true;
    };
  }, [photos, texts]);

  return {
    containerRef,
    preview,
    duration,
    lastChangedElement,
    isLoading,
    isBuffering,
    error,
  };
}
