import { findFieldElements } from "./findFieldTime";

type ClipSlot = {
  /** 자리의 길이(초). 구하지 못하면 null이다. */
  duration: number | null;
  reasons: string[];
};

/** 클립 자리의 길이를 <video>에서 읽고, 표기 규칙을 어긴 이유를 모두 찾는다. */
export function readClipSlot(document: Document, clipId: string): ClipSlot {
  const elements = findFieldElements(document, clipId);
  // 연결한 요소가 없거나 <video>가 아니라는 위반은 연결 검사가 알린다.
  if (
    elements.length === 0 ||
    elements.some(({ tagName }) => tagName.toLowerCase() !== "video")
  ) {
    return { duration: null, reasons: [] };
  }

  const root = document.querySelector("[data-composition-id]");
  const reasons: string[] = [];
  // 같은 클립을 여러 자리에 쓰면 길이가 모두 같아야 필요한 영상 길이를 정할 수 있다.
  const durations = new Set(
    elements.map((element) => Number(element.getAttribute("data-duration"))),
  );
  const [duration] = durations;
  const hasDuration =
    durations.size === 1 && Number.isFinite(duration) && duration! > 0;

  if (!hasDuration) {
    reasons.push(
      "<video>에 자리 길이(data-duration, 초)가 없거나 서로 다릅니다.",
    );
  }
  if (elements.some((element) => !element.hasAttribute("muted"))) {
    reasons.push("<video>에 muted가 없습니다.");
  }
  if (
    elements.some((element) => {
      const scene = element.parentElement?.closest("[data-start]") ?? null;
      return scene !== null && scene !== root;
    })
  ) {
    reasons.push("<video>를 data-start가 있는 장면 안에 넣을 수 없습니다.");
  }
  return { duration: hasDuration ? duration! : null, reasons };
}
