"use client";

import { useState } from "react";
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

import type { DraftPhoto, PhotoCrop } from "@/features/draft/types";
import type { Area } from "react-easy-crop";

// 1배는 ratio 안에서 가장 큰 크롭 영역이다.
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.01;

type Props = {
  // 크롭을 조정할 사진. null이면 창을 닫는다.
  photo: DraftPhoto | null;
  // 사진이 들어간 슬롯의 ratio(가로÷세로)
  ratio: number;
  onConfirm: (crop: PhotoCrop) => void;
  onCancel: () => void;
};

function clampFraction(value: number): number {
  return Math.min(1, Math.max(0, value));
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

type EditorProps = Omit<Props, "photo" | "onCancel"> & {
  photo: DraftPhoto;
  onCancel: () => void;
};

// 창을 열 때마다 새로 그려 이전 조정 값이 남지 않게 한다.
function PhotoCropEditor({ photo, ratio, onConfirm, onCancel }: EditorProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [crop, setCrop] = useState<PhotoCrop>(photo.crop);

  return (
    <>
      <DialogHeader>
        <DialogTitle>크롭 조정</DialogTitle>
        <DialogDescription>
          사진을 끌어 위치를 옮기고, 확대·축소해 영상에 보일 부분을 정해 주세요.
        </DialogDescription>
      </DialogHeader>
      <div className="bg-ink relative h-80 overflow-hidden rounded-xl">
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
        />
      </div>
      <input
        type="range"
        aria-label="확대·축소"
        min={MIN_ZOOM}
        max={MAX_ZOOM}
        step={ZOOM_STEP}
        value={zoom}
        onChange={(event) => setZoom(Number(event.target.value))}
        className="accent-foreground w-full"
      />
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button onClick={() => onConfirm(crop)}>완료</Button>
      </DialogFooter>
    </>
  );
}

// 정책: 유저는 원할 때만 크롭 영역을 조정한다. 크롭 영역을 이동하고 사진을 확대·축소할 수 있고, 비율은 바꿀 수 없다.
// 정책: 조정을 끝낸(완료) 뒤에만 저장하고 미리보기에 반영한다.
export function PhotoCropDialog({ photo, ratio, onConfirm, onCancel }: Props) {
  return (
    <Dialog
      open={photo !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        {photo && (
          <PhotoCropEditor
            key={photo.id}
            photo={photo}
            ratio={ratio}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
