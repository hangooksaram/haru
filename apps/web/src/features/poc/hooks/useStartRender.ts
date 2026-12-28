"use client";

import { useMutation } from "@tanstack/react-query";

export function useStartRender() {
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/poc/render", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error(`렌더 요청 실패 (${response.status})`);

      const { jobId } = (await response.json()) as { jobId: string };
      return jobId;
    },
  });
}
