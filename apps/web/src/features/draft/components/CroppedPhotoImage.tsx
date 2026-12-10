"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import type { PhotoCrop } from "@/features/draft/types";

type Props = {
  src: string;
  crop: PhotoCrop;
  alt: string;
  className?: string;
};

// 원본 사진에서 크롭 영역만 보여준다. 서버에 잘린 사진을 요청하지 않고 화면에서 원본의 위치만 옮긴다.
// 크롭 영역 전체가 보이도록 박스 안에 맞추고, 남는 공간은 여백으로 둔다.
export function CroppedPhotoImage({ src, crop, alt, className }: Props) {
  // 원본의 가로÷세로. 크롭 영역의 모양을 알려면 원본 크기가 필요해 이미지를 불러온 뒤에 정한다.
  const [loaded, setLoaded] = useState<{ src: string; aspect: number } | null>(
    null,
  );
  const imageAspect = loaded?.src === src ? loaded.aspect : null;
  const regionAspect = imageAspect
    ? (imageAspect * crop.width) / crop.height
    : null;

  return (
    <div
      className={cn(
        "bg-muted flex items-center justify-center overflow-hidden",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden",
          regionAspect !== null && regionAspect >= 1 ? "w-full" : "h-full",
        )}
        style={{ aspectRatio: regionAspect ?? 1 }}
      >
        {/* 크롭 위치는 사진마다 다른 런타임 값이라 인라인 style로 준다. (디자인 시스템 허용 예외 4) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            setLoaded({ src, aspect: naturalWidth / naturalHeight });
          }}
          className={cn(
            "absolute max-w-none",
            regionAspect === null && "invisible",
          )}
          style={{
            width: `${100 / crop.width}%`,
            height: `${100 / crop.height}%`,
            left: `${(-crop.x / crop.width) * 100}%`,
            top: `${(-crop.y / crop.height) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}
