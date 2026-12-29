"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number,
): { run: (...args: Args) => void; cancel: () => void } {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgsRef = useRef<Args | null>(null);

  useLayoutEffect(() => {
    callbackRef.current = callback;
  });

  // 화면을 벗어날 때 대기 중인 호출은 버리지 않고 즉시 실행한다.
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      const pendingArgs = pendingArgsRef.current;
      pendingArgsRef.current = null;
      if (pendingArgs) callbackRef.current(...pendingArgs);
    };
  }, []);

  const run = useCallback(
    (...args: Args) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      pendingArgsRef.current = args;
      timeoutRef.current = setTimeout(() => {
        pendingArgsRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs],
  );

  const cancel = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    pendingArgsRef.current = null;
  }, []);

  return { run, cancel };
}
