import { CreatomateRequestError } from "@/features/video/errors";

const CREATOMATE_RENDERS_URL = "https://api.creatomate.com/v2/renders";

// Creatomate render 객체 중 사용하는 필드. 웹훅 본문도 같은 render 객체다.
export type CreatomateRender = {
  id: string;
  status: string;
  url?: string;
  snapshot_url?: string;
  error_message?: string;
  metadata?: string;
};

type RequestCreatomateRenderParams = {
  templateId: string;
  modifications: Record<string, string>;
  webhookUrl: string;
  // 웹훅 본문에 그대로 돌아오는 값
  metadata: string;
};

// 렌더 요청은 즉시 202와 render 객체(status: planned)를 돌려주고, 결과는 웹훅으로 받는다.
export async function requestCreatomateRender({
  templateId,
  modifications,
  webhookUrl,
  metadata,
}: RequestCreatomateRenderParams): Promise<CreatomateRender> {
  const apiKey = process.env.CREATOMATE_API_KEY;
  if (!apiKey) {
    throw new Error("CREATOMATE_API_KEY 환경변수가 설정되지 않았습니다.");
  }

  const response = await fetch(CREATOMATE_RENDERS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      template_id: templateId,
      modifications,
      webhook_url: webhookUrl,
      metadata,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const retryAfter = response.headers.get("Retry-After");
    const retryHint = retryAfter ? ` (Retry-After: ${retryAfter}s)` : "";
    throw new CreatomateRequestError(
      `Creatomate 렌더 요청 실패: ${response.status}${retryHint} ${await response.text()}`,
    );
  }

  return (await response.json()) as CreatomateRender;
}
