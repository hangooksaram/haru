"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { TemplateClipElement } from "@/features/template/types";

export function useTemplateClipElements(templateId: string) {
  return useQuery({
    queryKey: ["template-clip-elements", templateId],
    queryFn: () =>
      requestApiJson<TemplateClipElement[]>(
        `/api/templates/${templateId}/clip-elements`,
        {
          errorMessage: "템플릿 클립 요소를 불러오지 못했습니다.",
        },
      ),
  });
}
