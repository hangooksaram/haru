"use client";

import { useMutation } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import { requestApiJson } from "@/lib/requestApi";

export function useCreateDraft() {
  return useMutation({
    mutationFn: async (templateId: string) => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
      }

      return requestApiJson<{ id: string }>("/api/drafts", {
        method: "POST",
        body: { templateId },
        errorMessage: "시안 생성에 실패했습니다.",
      });
    },
  });
}
