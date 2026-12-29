"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { TemplatePhotoElement } from "@/features/template/types";

export function useTemplatePhotoElements(templateId: string) {
  return useQuery({
    queryKey: ["template-photo-elements", templateId],
    queryFn: () =>
      requestApiJson<TemplatePhotoElement[]>(
        `/api/templates/${templateId}/photo-elements`,
        {
          errorMessage: "템플릿 사진 요소를 불러오지 못했습니다.",
        },
      ),
  });
}
