"use client";

import { useQuery } from "@tanstack/react-query";

import { requestApiJson } from "@/lib/requestApi";

import type { TemplateListItem } from "@/features/template/types";

export function useTemplates() {
  return useQuery({
    queryKey: ["templates"],
    queryFn: () =>
      requestApiJson<TemplateListItem[]>("/api/templates", {
        errorMessage: "템플릿 목록을 불러오지 못했습니다.",
      }),
  });
}
