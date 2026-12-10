import { NextResponse } from "next/server";

import { cropPhoto } from "@/features/draft/service/crop-photo";
import { verifyCroppedPhotoUrl } from "@/features/draft/service/cropped-photo-url";

// 원본 서명 URL의 유효 시간(1시간)과 맞춘다. 그 뒤에는 원본을 받아올 수 없다.
const CACHE_MAX_AGE_SECONDS = 60 * 60;

// Creatomate 미리보기(다른 도메인의 iframe)와 렌더 서버가 로그인 없이 받아가므로,
// 세션 대신 서명으로 요청을 확인하고 다른 도메인의 요청도 허용한다.
export async function GET(request: Request) {
  const verified = verifyCroppedPhotoUrl(new URL(request.url).searchParams);

  if (!verified) {
    return NextResponse.json(
      { error: "유효하지 않은 요청입니다." },
      { status: 403 },
    );
  }

  const source = await fetch(verified.sourceUrl);

  if (!source.ok) {
    return NextResponse.json(
      { error: "사진을 찾을 수 없습니다." },
      { status: 404 },
    );
  }

  const { data, contentType } = await cropPhoto(
    await source.arrayBuffer(),
    verified.crop,
  );

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": `public, max-age=${CACHE_MAX_AGE_SECONDS}, immutable`,
      "Access-Control-Allow-Origin": "*",
    },
  });
}
