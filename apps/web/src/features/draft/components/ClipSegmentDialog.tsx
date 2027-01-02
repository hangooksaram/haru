"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ClipSegmentTrack } from "@/features/draft/components/ClipSegmentTrack";
import { clampClipStartTime } from "@/features/draft/lib/clampClipStartTime";
import { formatClipTime } from "@/features/draft/lib/formatClipTime";

import type { TemplateClipElement } from "@/features/template/types";

type SegmentSource = {
  url: string;
  startTime: number;
  // 새로 올리거나 교체한 영상인지. 아니면 저장한 클립의 구간을 다시 고르는 것이다.
  isNew: boolean;
};

type Props = {
  // 구간을 고를 영상. null이면 창을 닫는다.
  source: SegmentSource | null;
  element: TemplateClipElement;
  // 영상을 재생하지 못할 때 source의 주소를 새로 받는다.
  onRefreshUrl: () => Promise<void>;
  onConfirm: (startTime: number) => void;
  onClose: () => void;
};

type EditorProps = Omit<Props, "source"> & { source: SegmentSource };

// 창을 열 때마다 새로 그려 이전에 고른 위치가 남지 않게 한다.
function ClipSegmentEditor({
  source,
  element,
  onRefreshUrl,
  onConfirm,
  onClose,
}: EditorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasReloadedRef = useRef(false);
  // 영상을 불러오기 전에는 null
  const [clipDuration, setClipDuration] = useState<number | null>(null);
  const [videoStatus, setVideoStatus] = useState<
    "shown" | "reloading" | "failed"
  >("shown");
  const [startTime, setStartTime] = useState(source.startTime);
  const endTime = startTime + element.duration;

  // 정책: 선택한 구간을 반복 재생한다. timeupdate는 간격이 길어 구간 끝을 지나치므로 화면을 그릴 때마다 확인한다.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || clipDuration === null) return;

    video.currentTime = startTime;
    let frameId = requestAnimationFrame(function loop() {
      const isOutside =
        video.currentTime >= endTime || video.currentTime < startTime - 0.1;
      if (!video.seeking && (isOutside || video.ended)) {
        video.currentTime = startTime;
      }
      // 영상 끝에 닿으면 브라우저가 멈추므로 다시 재생한다. 창을 닫아 끊긴 재생은 무시한다.
      if (video.paused) video.play().catch(() => undefined);
      frameId = requestAnimationFrame(loop);
    });

    return () => cancelAnimationFrame(frameId);
  }, [clipDuration, startTime, endTime]);

  // 고르던 구간(startTime)은 그대로 두고 영상만 새 주소로 다시 연다.
  async function reloadVideo() {
    setVideoStatus("reloading");
    await onRefreshUrl();
    setVideoStatus("shown");
  }

  // 정책: 재생하지 못하면 새 주소로 한 번 다시 재생하고, 그래도 안 되면 다시 시도 버튼을 노출한다.
  function handleVideoError() {
    setClipDuration(null);
    if (hasReloadedRef.current) {
      setVideoStatus("failed");
      return;
    }

    hasReloadedRef.current = true;
    void reloadVideo();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>영상 구간 고르기</DialogTitle>
        <DialogDescription>
          {element.label} · 틀을 좌우로 옮겨 영상에 넣을 {element.duration}초를
          골라 주세요.
          {source.isNew && " 완료하지 않고 닫으면 앞부분을 넣어요."}
        </DialogDescription>
      </DialogHeader>
      <div className="bg-ink flex h-64 items-center justify-center overflow-hidden rounded-xl sm:h-80">
        {videoStatus === "failed" && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-white/70">영상을 불러오지 못했습니다.</p>
            <Button variant="outline" size="sm" onClick={reloadVideo}>
              <RotateCcw aria-hidden="true" />
              다시 시도
            </Button>
          </div>
        )}
        {videoStatus === "reloading" && (
          <Loader2
            className="size-6 animate-spin text-white/70"
            aria-label="영상을 불러오는 중"
          />
        )}
        {videoStatus === "shown" && (
          // 정책: 비율이 자리와 다르면 가운데 부분만 나오므로, 실제로 나올 부분만 보여준다.
          <video
            ref={videoRef}
            src={source.url}
            muted
            playsInline
            preload="auto"
            aria-label="선택한 구간"
            onLoadedMetadata={(event) =>
              setClipDuration(event.currentTarget.duration)
            }
            onError={handleVideoError}
            style={{ aspectRatio: element.ratio }}
            className="max-h-full max-w-full object-cover"
          />
        )}
      </div>
      {clipDuration !== null && (
        <ClipSegmentTrack
          url={source.url}
          clipDuration={clipDuration}
          slotDuration={element.duration}
          startTime={startTime}
          onChange={(next) =>
            setStartTime(
              clampClipStartTime(next, clipDuration, element.duration),
            )
          }
        />
      )}
      <p className="text-center text-base font-medium tabular-nums">
        {formatClipTime(startTime)} ~ {formatClipTime(endTime)}
      </p>
      <DialogFooter>
        {!source.isNew && (
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
        )}
        <Button
          variant="secondary"
          disabled={clipDuration === null}
          onClick={() => onConfirm(startTime)}
        >
          완료
        </Button>
      </DialogFooter>
    </>
  );
}

export function ClipSegmentDialog({
  source,
  element,
  onRefreshUrl,
  onConfirm,
  onClose,
}: Props) {
  return (
    <Dialog
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        {source && (
          <ClipSegmentEditor
            source={source}
            element={element}
            onRefreshUrl={onRefreshUrl}
            onConfirm={onConfirm}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
