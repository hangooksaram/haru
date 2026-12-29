"use client";

import "./globals.css";

import { useEffect } from "react";

import { ErrorView } from "@/components/ErrorView";

type Props = {
  error: unknown;
  retry: () => void;
};

// 루트 layout 자체가 실패했을 때 layout을 대신하므로 html과 body를 직접 그린다.
export default function GlobalError({ error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ko" className="font-sans">
      <body>
        <title>하루</title>
        <ErrorView onRetry={retry} />
      </body>
    </html>
  );
}
