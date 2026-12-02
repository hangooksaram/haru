import type { CreatomateElement } from "@/lib/creatomate";

type RenderableSource = Record<string, unknown> & {
  duration: number;
  elements?: CreatomateElement[];
};

// {{이름}} 또는 {{이름|기본값}}. 2번째 그룹이 기본값이다.
const PLACEHOLDER_PATTERN = /\{\{[^{}|]+(?:\|([^{}]*))?\}\}/g;

// source 렌더는 modifications 없이 보내므로 엔진이 {{placeholder}}를 치환하지 않고 그대로 찍는다.
// 그래서 여기서 기본값으로 치환한다(기본값이 없으면 빈 문자열). composition 안쪽까지 적용한다.
function fillPlaceholderDefaults(
  elements: CreatomateElement[],
): CreatomateElement[] {
  return elements.map((element) => {
    if (element.type === "text" && element.text !== undefined) {
      return {
        ...element,
        text: element.text.replace(
          PLACEHOLDER_PATTERN,
          (_, defaultValue: string | undefined) => defaultValue ?? "",
        ),
      };
    }
    if (element.elements) {
      return {
        ...element,
        elements: fillPlaceholderDefaults(element.elements),
      };
    }
    return element;
  });
}

// 템플릿 source를 snapshot_time 시점 한 장(jpg)을 뽑는 렌더용 source로 바꾼다.
// DB의 snapshot_time은 원본 그대로 두고, 영상 길이를 넘는 값은 여기서만 duration으로 제한한다.
export function buildThumbnailRenderSource(
  source: RenderableSource,
  snapshotTime: number,
): RenderableSource & { output_format: "jpg"; snapshot_time: number } {
  return {
    ...source,
    ...(source.elements && {
      elements: fillPlaceholderDefaults(source.elements),
    }),
    output_format: "jpg",
    snapshot_time: Math.min(snapshotTime, source.duration),
  };
}
