"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { TemplateDetail } from "@/features/template/types";

export function useTemplate(templateId: string) {
  return useQuery({
    queryKey: ["template", templateId],
    queryFn: () =>
      requestApiJson<TemplateDetail>(`/api/templates/${templateId}`, {
        errorMessage: "템플릿을 불러오지 못했습니다.",
      }),
  });
}
