import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type { CheckResult, RegisterResult } from "@/features/template/types";
import type { TemplateEdits } from "@haru/video-engine/types";

type Status = "idle" | "checking" | "registering";
type CheckedTemplate = Extract<CheckResult, { success: true }>;

const FALLBACK_MESSAGE = "처리 중 오류가 발생했습니다.";

async function sendRequest<T>(
  method: "POST" | "PATCH",
  url: string,
  body: BodyInit,
) {
  const response = await fetch(url, { method, body }).catch(() => null);
  return (await response?.json().catch(() => null)) as T | null | undefined;
}

// 템플릿 zip을 검사하고 고친 뒤, 통과하면 등록(templateId가 없을 때)하거나 업데이트한다.
export function useTemplateUpload(templateId?: string) {
  const [status, setStatus] = useState<Status>("idle");
  const [checked, setChecked] = useState<CheckedTemplate | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();
  // 검사할 때마다 바뀌는 번호. 입력칸을 새 결과로 다시 채울 때 쓴다.
  const [checkCount, setCheckCount] = useState(0);
  const isBusyRef = useRef(false);

  function showError(text: string) {
    setMessage(text);
    toast.error(text);
  }

  async function runCheck(request: () => ReturnType<typeof sendCheck>) {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setStatus("checking");
    setMessage(null);

    const result = await request();
    isBusyRef.current = false;
    setStatus("idle");
    if (!result?.success) {
      showError(result?.message ?? FALLBACK_MESSAGE);
      return;
    }
    setChecked(result);
    setCheckCount((count) => count + 1);
  }

  function sendCheck(method: "POST" | "PATCH", path: string, body: BodyInit) {
    return sendRequest<CheckResult>(
      method,
      `/api/templates/check${path}`,
      body,
    );
  }

  async function check(file: File) {
    setChecked(null);
    await runCheck(() => sendCheck("POST", "", file));
  }

  async function edit(edits: TemplateEdits) {
    if (!checked) return;
    await runCheck(() =>
      sendCheck("PATCH", `/${checked.checkId}`, JSON.stringify(edits)),
    );
  }

  // 성공하면 true를 돌려준다.
  async function register(name: string) {
    if (!checked?.isPassed || isBusyRef.current) return false;
    isBusyRef.current = true;
    setStatus("registering");
    setMessage(null);

    const { checkId } = checked;
    const result = await sendRequest<RegisterResult>(
      "POST",
      "/api/templates",
      JSON.stringify(templateId ? { checkId, templateId } : { checkId, name }),
    );
    isBusyRef.current = false;
    setStatus("idle");
    if (!result?.success) {
      showError(result?.message ?? FALLBACK_MESSAGE);
      return false;
    }

    const successMessage =
      result.result === "registered" ? "등록 완료" : "업데이트 완료";
    setChecked(null);
    setMessage(successMessage);
    toast.success(successMessage);
    router.refresh();
    return true;
  }

  return {
    checked,
    checkCount,
    message,
    isChecking: status === "checking",
    isRegistering: status === "registering",
    check,
    edit,
    register,
  };
}
