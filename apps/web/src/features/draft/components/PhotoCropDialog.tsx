"use client";

import { useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import Cropper from "react-easy-crop";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { computeAutoCrop } from "@/features/draft/lib/computeAutoCrop";

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { Area, MediaSize } from "react-easy-crop";

// 1배는 ratio 안에서 가장 큰 크롭 영역이다.
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.01;
// −/+ 버튼을 한 번 누를 때 바뀌는 배율
const ZOOM_BUTTON_STEP = 0.1;
// 가운데·1배. 자동 크롭과 같은 영역이다.
const INITIAL_POSITION = { x: 0, y: 0 };

type Props = {
  // 위치를 조정할 사진. null이면 창을 닫는다.
  photo: DraftPhoto | null;
  // 사진이 들어간 슬롯의 ratio(가로÷세로)
  ratio: number;
  // 어느 슬롯의 사진인지 보여주는 이름 (예: "아기돌사진 · 01")
  slotCaption: string;
  onConfirm: (crop: PhotoCrop) => void;
  onCancel: () => void;
};

function clampFraction(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

// react-easy-crop은 영역을 0~100(%)으로 주므로 저장 형식(0~1)으로 바꾼다.
function toPhotoCrop(area: Area): PhotoCrop {
  return {
    x: clampFraction(area.x / 100),
    y: clampFraction(area.y / 100),
    width: clampFraction(area.width / 100),
    height: clampFraction(area.height / 100),
  };
}

function toArea(crop: PhotoCrop): Area {
  return {
    x: crop.x * 100,
    y: crop.y * 100,
    width: crop.width * 100,
    height: crop.height * 100,
  };
}

type EditorProps = Omit<Props, "photo"> & {
  photo: DraftPhoto;
};

// 창을 열 때마다 새로 그려 이전 조정 값이 남지 않게 한다.
function PhotoCropEditor({
  photo,
  ratio,
  slotCaption,
  onConfirm,
  onCancel,
}: EditorProps) {
  const [position, setPosition] = useState(INITIAL_POSITION);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [crop, setCrop] = useState<PhotoCrop>(photo.crop);
  // 원본을 불러오기 전에는 null. 원래대로 되돌릴 때 원본 비율이 필요하다.
  const [mediaSize, setMediaSize] = useState<MediaSize | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  // 라이브러리가 위치를 소수로 다시 계산하므로 1px 미만 차이는 같은 위치로 본다.
  const isAtInitial =
    zoom === MIN_ZOOM &&
    Math.abs(position.x - INITIAL_POSITION.x) < 1 &&
    Math.abs(position.y - INITIAL_POSITION.y) < 1;

  // 정책: 원래대로를 누르면 자동 크롭한 영역(가운데·1배)으로 되돌린다. 저장은 완료를 눌러야 한다.
  function resetToAutoCrop() {
    if (!mediaSize) return;

    setPosition(INITIAL_POSITION);
    setZoom(MIN_ZOOM);
    setCrop(
      computeAutoCrop(mediaSize.naturalWidth / mediaSize.naturalHeight, ratio),
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>보일 부분 정하기</DialogTitle>
        <DialogDescription>
          {slotCaption} · 사진을 끌어 옮기고 확대·축소해 영상에 보일 부분을 정해
          주세요.
        </DialogDescription>
      </DialogHeader>
      <div className="bg-ink relative h-80 overflow-hidden rounded-xl sm:h-112">
        <Cropper
          image={photo.url}
          aspect={ratio}
          crop={position}
          zoom={zoom}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          initialCroppedAreaPercentages={toArea(photo.crop)}
          onCropChange={setPosition}
          onZoomChange={setZoom}
          onCropComplete={(area) => setCrop(toPhotoCrop(area))}
          onMediaLoaded={setMediaSize}
          onInteractionStart={() => setHasInteracted(true)}
        />
        {!mediaSize && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Skeleton className="absolute inset-0 rounded-none bg-white/10" />
            <span className="relative text-sm text-white/70">
              사진 불러오는 중
            </span>
          </div>
        )}
        {mediaSize && !hasInteracted && (
          <div className="bg-ink/80 pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs whitespace-nowrap text-white">
            <span className="md:hidden">
              끌어서 옮기기 · 두 손가락으로 확대
            </span>
            <span className="hidden md:inline">
              끌어서 옮기기 · 스크롤로 확대
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="축소"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => setZoom(clampZoom(zoom - ZOOM_BUTTON_STEP))}
        >
          <ZoomOut />
        </Button>
        <Slider
          aria-label="확대·축소"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={ZOOM_STEP}
          value={[zoom]}
          onValueChange={([value]) => setZoom(value)}
          // 브랜드색은 CTA·진행 표시에만 쓰므로 채워진 구간을 기본 글자색으로 바꾼다.
          className="[&_[data-slot=slider-range]]:bg-foreground"
        />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="확대"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => setZoom(clampZoom(zoom + ZOOM_BUTTON_STEP))}
        >
          <ZoomIn />
        </Button>
        <span className="text-muted-foreground w-10 text-right text-xs tabular-nums">
          {zoom.toFixed(1)}배
        </span>
      </div>
      <DialogFooter className="sm:justify-between">
        <Button
          variant="ghost"
          disabled={!mediaSize || isAtInitial}
          onClick={resetToAutoCrop}
        >
          원래대로
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" onClick={onCancel}>
            취소
          </Button>
          <Button variant="secondary" onClick={() => onConfirm(crop)}>
            완료
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

// 정책: 유저는 원할 때만 보일 부분을 조정한다. 크롭 영역을 이동하고 사진을 확대·축소할 수 있고, 비율은 바꿀 수 없다.
// 정책: 조정을 끝낸(완료) 뒤에만 저장하고 미리보기에 반영한다.
export function PhotoCropDialog({
  photo,
  ratio,
  slotCaption,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Dialog
      open={photo !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        {photo && (
          <PhotoCropEditor
            key={photo.id}
            photo={photo}
            ratio={ratio}
            slotCaption={slotCaption}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
