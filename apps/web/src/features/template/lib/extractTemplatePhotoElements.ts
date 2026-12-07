import type {
  TemplatePhotoElement,
  TemplatePhotoFit,
} from "@/features/template/types";

const PHOTO_FITS: readonly TemplatePhotoFit[] = ["cover", "contain", "fill"];

function isPhotoFit(value: unknown): value is TemplatePhotoFit {
  return PHOTO_FITS.includes(value as TemplatePhotoFit);
}

function toPhotoElement(element: unknown): TemplatePhotoElement | null {
  if (typeof element !== "object" || element === null) return null;

  const { type, name, ratio, fit } = element as {
    type?: unknown;
    name?: unknown;
    ratio?: unknown;
    fit?: unknown;
  };

  if (type !== "image" || typeof name !== "string") return null;
  if (typeof ratio !== "number" || ratio <= 0 || !isPhotoFit(fit)) return null;

  return { name, ratio, fit };
}

// 템플릿 elements에서 사진 요소의 name, ratio, fit을 배열 순서대로 추출한다.
export function extractTemplatePhotoElements(
  elements: unknown,
): TemplatePhotoElement[] {
  if (!Array.isArray(elements)) return [];

  return elements
    .map(toPhotoElement)
    .filter((element): element is TemplatePhotoElement => element !== null);
}
