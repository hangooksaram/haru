"use client";

import { useEffect } from "react";

import { ErrorView } from "@/components/ErrorView";

type Props = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorView onRetry={retry} />;
}
