"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import { createTemplatePreview } from "@haru/video-engine/browser";

import { buildPreviewValues } from "@/features/draft/lib/buildPreviewValues";
import { useTemplate } from "@/features/template/hooks/useTemplate";
import { useTemplateClipElements } from "@/features/template/hooks/useTemplateClipElements";
import { useTemplatePhotoElements } from "@/features/template/hooks/useTemplatePhotoElements";
import { useTemplateTextElements } from "@/features/template/hooks/useTemplateTextElements";

import type { useDraft } from "@/features/draft/hooks/useDraft";
import type { PreviewValue } from "@/features/draft/lib/buildPreviewValues";
import type {
  Draft,
  DraftClip,
  DraftPhoto,
  DraftSavedText,
} from "@/features/draft/types";
import type {
  PreviewValues,
  TemplatePreview,
} from "@haru/video-engine/browser";

type Options = {
  templateId: string;
  // 시안을 불러오기 전이면 undefined. 불러온 뒤에 미리보기를 연다.
  photos: DraftPhoto[] | undefined;
  clips: DraftClip[] | undefined;
  texts: DraftSavedText[] | undefined;
  // 사진·클립 주소가 만료됐을 때 새 주소를 받기 위해 시안을 다시 조회한다.
  refetchDraft: ReturnType<typeof useDraft>["refetch"];
  autoplay?: boolean;
};

type VersionedValues = Record<string, PreviewValue>;

// opening: 처음 여는 중, updating: 바뀐 값을 반영하는 중
type PreviewStatus = "opening" | "ready" | "updating" | "error";

function toRawValues(values: VersionedValues): PreviewValues {
  return Object.fromEntries(
    Object.entries(values).map(([id, { value }]) => [id, value]),
  );
}

function findChangedIds(
  prev: VersionedValues,
  next: VersionedValues,
): string[] {
  return Object.keys(next).filter(
    (id) => next[id].version !== prev[id]?.version,
  );
}

// 템플릿 미리보기를 열고, 시안의 사진·클립·텍스트가 바뀌면 반영한다.
export function useDraftPreview({
  templateId,
  photos,
  clips,
  texts,
  refetchDraft,
  autoplay = false,
}: Options) {
  const { data: template, isError: isTemplateError } = useTemplate(templateId);
  const { data: textElements } = useTemplateTextElements(templateId);
  const { data: photoElements } = useTemplatePhotoElements(templateId);
  const { data: clipElements } = useTemplateClipElements(templateId);
  const [containerNode, containerRef] = useState<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<PreviewStatus>("opening");
  const [activeElementName, setActiveElementName] = useState<string | null>(
    null,
  );
  const previewRef = useRef<TemplatePreview | null>(null);
  const appliedValuesRef = useRef<VersionedValues>({});
  // 사진·클립 실패로 이미 다시 열었는지. 계속 실패하는 파일 때문에 끝없이 다시 열지 않게 한다.
  const hasReopenedRef = useRef(false);

  const previewUrl = template?.previewUrl;
  const values =
    textElements && photoElements && clipElements && photos && clips && texts
      ? buildPreviewValues({
          textElements,
          photoElements,
          clipElements,
          photos,
          clips,
          texts,
        })
      : null;
  const isValuesReady = values !== null;

  // 조회하는 동안 입력한 글자도 들어가도록 다시 여는 시점의 텍스트를 쓴다.
  const reopenWithFreshUrls = useEffectEvent(
    (preview: TemplatePreview, draft: Draft) => {
      if (!textElements || !photoElements || !clipElements || !texts) return;

      const nextValues = buildPreviewValues({
        textElements,
        photoElements,
        clipElements,
        photos: draft.photos,
        clips: draft.clips,
        texts,
      });
      appliedValuesRef.current = nextValues;
      preview.reopen(toRawValues(nextValues));
      if (autoplay) preview.play();
    },
  );

  // 사진·클립 주소는 1시간 뒤 만료된다. 새 주소로 한 번 다시 열고, 그래도 실패하면 오류를 보여준다.
  const recoverFromMediaError = useEffectEvent(
    async (preview: TemplatePreview) => {
      if (hasReopenedRef.current) {
        setStatus("error");
        return;
      }

      hasReopenedRef.current = true;
      setStatus((prev) => (prev === "opening" ? "opening" : "updating"));
      const { data: draft, isError } = await refetchDraft();
      // 조회하는 동안 미리보기를 닫았거나 다시 열었으면 그만둔다.
      if (previewRef.current !== preview) return;

      if (isError || !draft) {
        setStatus("error");
        return;
      }
      reopenWithFreshUrls(preview, draft);
    },
  );

  // 여는 시점의 최신 값을 쓰되, 값이 바뀔 때마다 다시 열지는 않도록 effect event로 부른다.
  const openPreview = useEffectEvent((container: HTMLElement, url: string) => {
    if (!values) return null;

    appliedValuesRef.current = values;
    const preview = createTemplatePreview(container, {
      templateUrl: url,
      values: toRawValues(values),
      onLoadingChange: (isLoading) => {
        // 사진·클립까지 모두 받아 열었으므로, 다음에 실패하면 다시 시도할 수 있다.
        if (!isLoading) hasReopenedRef.current = false;
        setStatus((prev) => {
          if (!isLoading) return "ready";
          return prev === "opening" ? "opening" : "updating";
        });
      },
      onError: () => setStatus("error"),
      onMediaError: () => recoverFromMediaError(preview),
    });
    // 미리보기를 열기 전에 선택한 항목이 있으면 그 위치에서 시작한다.
    if (activeElementName) preview.showField(activeElementName);
    if (autoplay) preview.play();

    return preview;
  });

  useEffect(() => {
    if (!containerNode || !previewUrl || !isValuesReady) return;

    const preview = openPreview(containerNode, previewUrl);
    previewRef.current = preview;

    return () => {
      previewRef.current = null;
      preview?.dispose();
      // 다음 미리보기가 로딩 상태에서 시작하도록 되돌린다.
      setStatus("opening");
    };
  }, [containerNode, previewUrl, isValuesReady]);

  // 항목을 선택하면 그 항목이 나오는 위치에서 멈춘다. 재생하지 않는다.
  const selectElement = useCallback((name: string) => {
    setActiveElementName(name);
    previewRef.current?.showField(name);
  }, []);

  const applyValues = useEffectEvent((nextValues: VersionedValues) => {
    const preview = previewRef.current;
    if (!preview) return;

    const changedIds = findChangedIds(appliedValuesRef.current, nextValues);
    if (changedIds.length === 0) return;

    // 바뀌지 않은 항목은 넣어 둔 주소를 그대로 쓴다. 서명만 바뀐 클립 때문에 미리보기를 다시 열지 않게 한다.
    const mergedValues = { ...appliedValuesRef.current };
    changedIds.forEach((id) => (mergedValues[id] = nextValues[id]));
    appliedValuesRef.current = mergedValues;
    preview.setValues(toRawValues(mergedValues));
    // 정책: 반영하면 그 항목의 위치로 이동해 멈춘다.
    // 처음 복원처럼 여러 항목이 한꺼번에 바뀌면 이동할 곳이 정해져 있지 않아 그대로 둔다.
    if (changedIds.length === 1) selectElement(changedIds[0]);
  });

  useEffect(() => {
    if (values) applyValues(values);
  }, [values]);

  return {
    containerRef,
    aspectRatio: template?.aspectRatio ?? "16:9",
    isLoading: status === "opening",
    isBuffering: status === "updating",
    error:
      status === "error" || isTemplateError
        ? "미리보기를 불러오지 못했습니다."
        : null,
    activeElementName,
    selectElement,
  };
}
