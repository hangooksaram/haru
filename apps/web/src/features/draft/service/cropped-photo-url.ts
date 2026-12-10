import { createHmac, timingSafeEqual } from "crypto";

import { isValidPhotoCrop } from "@/features/draft/lib/isValidPhotoCrop";

import type { PhotoCrop } from "@/features/draft/types";

// Creatomate(미리보기·렌더)는 사진을 URL로만 받고 크롭 영역을 지정하는 속성이 없다.
// 그래서 잘린 사진 파일을 따로 저장하지 않고, 요청할 때마다 서버가 원본을 잘라 응답하는 주소를 넘긴다.
// 주소를 바꿔 다른 사진이나 다른 사이트 이미지를 받아오지 못하도록 서버만 아는 키로 서명한다.
const CROPPED_PHOTO_PATH = "/api/photos/cropped";
const CROP_KEYS = ["x", "y", "width", "height"] as const;

function getSecret(): string {
  const secret = process.env.PHOTO_CROP_URL_SECRET;
  if (!secret) throw new Error("PHOTO_CROP_URL_SECRET이 설정되지 않았습니다.");
  return secret;
}

function sign(sourceUrl: string, cropParams: string[]): string {
  return createHmac("sha256", getSecret())
    .update([sourceUrl, ...cropParams].join("\n"))
    .digest("base64url");
}

// 원본은 Supabase Storage의 서명 URL만 받는다. (사진 접근에 서비스 키를 쓰지 않는 정책 유지)
function isAllowedSource(sourceUrl: string): boolean {
  return sourceUrl.startsWith(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/sign/`,
  );
}

export function buildCroppedPhotoUrl(
  sourceUrl: string,
  crop: PhotoCrop,
): string {
  const cropParams = CROP_KEYS.map((key) => String(crop[key]));
  const url = new URL(CROPPED_PHOTO_PATH, process.env.APP_URL);

  url.searchParams.set("src", sourceUrl);
  CROP_KEYS.forEach((key, index) =>
    url.searchParams.set(key, cropParams[index]),
  );
  url.searchParams.set("sig", sign(sourceUrl, cropParams));

  return url.toString();
}

// 서명이 맞으면 원본 주소와 크롭 영역을, 아니면 null을 돌려준다.
export function verifyCroppedPhotoUrl(
  searchParams: URLSearchParams,
): { sourceUrl: string; crop: PhotoCrop } | null {
  const sourceUrl = searchParams.get("src");
  const signature = searchParams.get("sig");
  const cropParams = CROP_KEYS.map((key) => searchParams.get(key));

  if (!sourceUrl || !signature || cropParams.some((value) => value === null)) {
    return null;
  }

  const expected = Buffer.from(sign(sourceUrl, cropParams as string[]));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length) return null;
  if (!timingSafeEqual(expected, actual)) return null;
  if (!isAllowedSource(sourceUrl)) return null;

  const [x, y, width, height] = cropParams.map(Number);
  const crop = { x, y, width, height };
  if (!isValidPhotoCrop(crop)) return null;

  return { sourceUrl, crop };
}
