import {
  findFieldElements,
  findFieldScene,
  findFieldTime,
} from "./findFieldTime";

import type { HyperframesPlayer } from "@hyperframes/player";

// 외부 CDN 대신 haru가 제공하는 실행 코드. (apps/web/public)
// @hyperframes/player 버전을 바꾸면 파일과 경로도 함께 바꾼다.
const RUNTIME_SRC = "/hyperframes/0.10.58/hyperframe.runtime.iife.js";

// 미리보기에서만 canvas의 이미지 축소 품질을 high에서 medium으로 낮춘다.
// high는 큰 이미지를 매 프레임 그리는 템플릿에서 재생이 초당 10프레임 아래로 떨어진다. 화질 차이는 거의 없다.
// 템플릿 파일은 바꾸지 않으므로 최종 영상은 원래 품질로 제작된다.
const LOWER_IMAGE_SMOOTHING_SCRIPT = `{
  const prototype = CanvasRenderingContext2D.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "imageSmoothingQuality");
  // 이 설정을 지원하지 않는 브라우저에서는 그대로 둔다.
  if (descriptor) {
    Object.defineProperty(prototype, "imageSmoothingQuality", {
      ...descriptor,
      set(quality) {
        descriptor.set.call(this, quality === "high" ? "medium" : quality);
      },
    });
  }
}`;

// 템플릿 안의 사진이 실패하면 iframe 요소에 알린다.
// 여는 도중에 실패한 사진도 놓치지 않도록 템플릿의 다른 스크립트보다 먼저 실행한다.
const PHOTO_ERROR_EVENT = "haru:photoerror";
const REPORT_PHOTO_ERROR_SCRIPT = `document.addEventListener("error", (event) => {
  if (event.target instanceof HTMLImageElement && event.target.hasAttribute("data-var-src")) {
    window.frameElement?.dispatchEvent(new Event("${PHOTO_ERROR_EVENT}"));
  }
}, true);`;

type Options = {
  /** 템플릿 index.html의 주소. 안의 요소를 읽고 바꾸므로 화면과 같은 도메인이어야 한다. */
  templateUrl: string;
  /** 입력 항목 id → 글자 또는 사진 주소. 항상 모든 항목을 넣는다. */
  values: Record<string, string>;
  onLoadingChange: (isLoading: boolean) => void;
  onError: () => void;
  /** 입력 항목의 사진을 받지 못했을 때. 한 번 여는 동안 여러 장이 실패해도 한 번만 부른다. */
  onPhotoError: () => void;
};

export type TemplatePreview = {
  setValues: (values: Record<string, string>) => void;
  /** 항목이 나오는 장면으로 이동해 멈춘다. 준비 전이면 준비된 뒤 이동한다. */
  showField: (fieldId: string) => void;
  play: () => void;
  /** 새 값으로 처음부터 다시 연다. 보던 시점은 유지한다. */
  reopen: (values: Record<string, string>) => void;
  dispose: () => void;
};

/**
 * 값을 넣은 상태로 열리는 템플릿 HTML을 만든다.
 * 템플릿에 따라 값을 처음 한 번만 읽으므로, 다른 스크립트보다 먼저 값을 넣는다.
 */
function buildPreviewHtml(
  templateHtml: string,
  templateUrl: string,
  values: Record<string, string>,
) {
  const document = new DOMParser().parseFromString(templateHtml, "text/html");
  // 템플릿이 상대 경로로 적은 파일(assets/…)을 원래 위치에서 찾게 한다.
  const base = document.createElement("base");
  base.href = templateUrl;
  const script = document.createElement("script");
  // 값에 </script>가 있어도 스크립트가 끊기지 않게 한다.
  script.textContent = `window.__hfVariables = ${JSON.stringify(values).replace(/</g, "\\u003c")};
${LOWER_IMAGE_SMOOTHING_SCRIPT}
${REPORT_PHOTO_ERROR_SCRIPT}`;
  document.head.prepend(base, script);

  return `<!doctype html>\n${document.documentElement.outerHTML}`;
}

/** 열려 있는 템플릿의 요소를 바꾼다. */
function replaceFieldValue(document: Document, fieldId: string, value: string) {
  for (const element of findFieldElements(document, fieldId)) {
    if (element.hasAttribute("data-var-src")) {
      element.setAttribute("src", value);
    } else {
      element.textContent = value;
    }
  }
}

/** container 안에 템플릿 미리보기를 연다. */
export function createTemplatePreview(
  container: HTMLElement,
  { templateUrl, values, onLoadingChange, onError, onPhotoError }: Options,
): TemplatePreview {
  const absoluteUrl = new URL(templateUrl, window.location.href).href;
  let player: HyperframesPlayer | null = null;
  let templateHtml = "";
  let latestValues = values;
  let appliedValues = values;
  let shownFieldId: string | null = null;
  let resumeTime = 0;
  let isReady = false;
  let hasPhotoError = false;
  let shouldPlay = false;
  let isDisposed = false;

  function load(target: HyperframesPlayer) {
    isReady = false;
    hasPhotoError = false;
    onLoadingChange(true);
    appliedValues = latestValues;
    target.setAttribute(
      "srcdoc",
      buildPreviewHtml(templateHtml, absoluteUrl, appliedValues),
    );
  }

  function applyLatestValues(target: HyperframesPlayer) {
    const document = target.iframeElement.contentDocument;
    if (!document) return;

    const changedIds = Object.keys(latestValues).filter(
      (id) => latestValues[id] !== appliedValues[id],
    );
    // 장면에 놓이지 않은 항목은 템플릿이 값을 읽어 직접 그린 것이라, 요소를 바꿔도 화면이 바뀌지 않는다.
    // 사진이 실패한 화면도 그려지지 않은 상태일 수 있으므로, 이때는 새 값으로 다시 연다.
    if (
      changedIds.some(
        (id) => hasPhotoError || findFieldScene(document, id) === null,
      )
    ) {
      resumeTime = target.currentTime;
      load(target);
      return;
    }

    changedIds.forEach((id) =>
      replaceFieldValue(document, id, latestValues[id]),
    );
    appliedValues = latestValues;
  }

  function seekToShownField(target: HyperframesPlayer) {
    const document = target.iframeElement.contentDocument;
    const time =
      shownFieldId !== null && document
        ? findFieldTime(document, shownFieldId)
        : null;
    shownFieldId = null;
    // seek는 해당 시점으로 이동한 뒤 멈춘다.
    if (time !== null) target.seek(time);
  }

  function handleReady() {
    if (!player) return;
    isReady = true;
    // 여는 동안 바뀐 값을 반영한다. 다시 열어야 하면 다음 ready에서 이어간다.
    applyLatestValues(player);
    if (!isReady) return;

    if (resumeTime > 0) player.seek(resumeTime);
    seekToShownField(player);
    if (shouldPlay) player.play();
    shouldPlay = false;
  }

  async function open() {
    // 브라우저에서만 불러올 수 있는 코드라 미리보기를 열 때 가져온다.
    const [response] = await Promise.all([
      fetch(absoluteUrl),
      import("@hyperframes/player"),
    ]);
    if (!response.ok) throw new Error(`템플릿 요청 실패: ${response.status}`);
    templateHtml = await response.text();
    if (isDisposed) return;

    player = document.createElement("hyperframes-player") as HyperframesPlayer;
    player.setAttribute("runtime-src", RUNTIME_SRC);
    player.setAttribute("controls", "");
    player.style.cssText = "display:block;width:100%;height:100%";
    player.addEventListener("ready", handleReady);
    player.addEventListener("assetsready", () => {
      if (isReady && !hasPhotoError && !isDisposed) onLoadingChange(false);
    });
    player.addEventListener("error", () => {
      if (!isDisposed) onError();
    });
    player.iframeElement.addEventListener(PHOTO_ERROR_EVENT, () => {
      if (hasPhotoError || isDisposed) return;
      hasPhotoError = true;
      onPhotoError();
    });
    load(player);
    container.append(player);
  }

  open().catch(() => {
    if (!isDisposed) onError();
  });

  return {
    setValues(nextValues) {
      latestValues = nextValues;
      if (player && isReady) applyLatestValues(player);
    },
    showField(fieldId) {
      shownFieldId = fieldId;
      if (player && isReady) seekToShownField(player);
    },
    play() {
      if (player && isReady) player.play();
      else shouldPlay = true;
    },
    reopen(nextValues) {
      latestValues = nextValues;
      if (!player) return;
      // 여는 중이면 현재 시점이 아직 0이므로 돌아갈 시점을 그대로 둔다.
      if (isReady) resumeTime = player.currentTime;
      load(player);
    },
    dispose() {
      isDisposed = true;
      player?.remove();
    },
  };
}
