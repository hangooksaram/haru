"use client";

import { useEffect, useState } from "react";

// Supabase 기본값(SMTP Max Frequency)과 같은 60초.
const RESEND_COOLDOWN_SECONDS = 60;

// 코드 입력 화면에 들어오는 시점에는 항상 방금 코드를 보냈으므로 60초부터 센다.
export function useResendCountdown() {
  const [remainingSeconds, setRemainingSeconds] = useState(
    RESEND_COOLDOWN_SECONDS,
  );

  useEffect(() => {
    if (remainingSeconds <= 0) return;

    const timer = setTimeout(() => setRemainingSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [remainingSeconds]);

  return {
    remainingSeconds,
    restart: () => setRemainingSeconds(RESEND_COOLDOWN_SECONDS),
  };
}
