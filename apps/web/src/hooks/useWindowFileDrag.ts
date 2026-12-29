"use client";

import { useEffect, useState } from "react";

const DRAG_IDLE_END_MS = 600;

// 창 위로 파일을 끌고 있는지 알려준다. 파일을 놓아도 브라우저가 새 탭에서 열지 않도록 기본 동작도 막는다.
// 끄는 도중 커서 아래 요소가 바뀌면 dragleave가 오지 않아 enter/leave 수를 셀 수 없으므로,
// 창 밖으로 나가거나 dragover가 끊기면(ESC 취소 등) 드래그가 끝난 것으로 본다.
export function useWindowFileDrag(): boolean {
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    function hasFiles(event: globalThis.DragEvent) {
      return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    function endDrag() {
      clearTimeout(idleTimer);
      setIsDraggingFile(false);
    }

    function handleWindowDragEnter(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      setIsDraggingFile(true);
    }

    // 브라우저는 끄는 동안 dragover를 최대 약 550ms 간격으로 보내므로, 그보다 길게 끊기면 드래그가 끝난 것으로 본다.
    function handleWindowDragOver(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsDraggingFile(true);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(endDrag, DRAG_IDLE_END_MS);
    }

    // 창 밖으로 나가면 들어갈 요소가 없어 relatedTarget이 null이다.
    function handleWindowDragLeave(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      if (event.relatedTarget === null) endDrag();
    }

    function handleWindowDrop(event: globalThis.DragEvent) {
      if (!hasFiles(event)) return;
      endDrag();
      event.preventDefault();
    }

    window.addEventListener("dragenter", handleWindowDragEnter);
    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("dragleave", handleWindowDragLeave);
    window.addEventListener("drop", handleWindowDrop);

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener("dragenter", handleWindowDragEnter);
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("dragleave", handleWindowDragLeave);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, []);

  return isDraggingFile;
}
