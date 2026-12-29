"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { TemplateTextElement } from "@/features/template/types";

export function useTemplateTextElements(templateId: string) {
  return useQuery({
    queryKey: ["template-text-elements", templateId],
    queryFn: () =>
      requestApiJson<TemplateTextElement[]>(
        `/api/templates/${templateId}/text-elements`,
        {
          errorMessage: "템플릿 텍스트 요소를 불러오지 못했습니다.",
        },
      ),
  });
}
