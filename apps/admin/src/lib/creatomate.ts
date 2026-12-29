import "server-only";

const CREATOMATE_API_URL = "https://api.creatomate.com";

export type CreatomateTemplate = {
  id: string;
  name: string;
  tags: string[];
  created_at: string;
  updated_at: string;
};

// 숫자는 px, 문자열은 "50%", "10 vw"처럼 단위를 붙인다. null은 자동 크기다.
export type CreatomateLength = number | string | null;

export type CreatomateElement = {
  id: string;
  type: string;
  name?: string;
  dynamic?: boolean;
  source?: string;
  text?: string;
  width?: CreatomateLength;
  height?: CreatomateLength;
  aspect_ratio?: number | null;
  fit?: string;
  x_padding?: CreatomateLength;
  y_padding?: CreatomateLength;
  top_padding?: CreatomateLength;
  bottom_padding?: CreatomateLength;
  left_padding?: CreatomateLength;
  right_padding?: CreatomateLength;
  elements?: CreatomateElement[];
};

export type CreatomateTemplateDetail = CreatomateTemplate & {
  source: {
    width: number;
    height: number;
    duration: number;
    snapshot_time?: number;
    elements: CreatomateElement[];
  };
};

// Next.js의 fetch 캐싱 확장(getTemplates에서 사용). Next 의존성 없이 여기서만 타입을 정의한다.
type CreatomateFetchInit = RequestInit & {
  next?: { revalidate?: number | false; tags?: string[] };
};

async function requestCreatomate(
  path: string,
  init: CreatomateFetchInit,
): Promise<Response> {
  const apiKey = process.env.CREATOMATE_API_KEY;
  if (!apiKey) {
    throw new Error("CREATOMATE_API_KEY 환경변수가 설정되지 않았습니다.");
  }

  return fetch(`${CREATOMATE_API_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  } as RequestInit);
}

// 어드민 템플릿 목록은 1시간 캐싱하고, "새로고침"에서 이 태그로 무효화한다.
export const CREATOMATE_TEMPLATES_CACHE_TAG = "creatomate-templates";

export async function getCreatomateTemplates(): Promise<CreatomateTemplate[]> {
  const response = await requestCreatomate("/v1/templates", {
    next: { revalidate: 3600, tags: [CREATOMATE_TEMPLATES_CACHE_TAG] },
  });

  if (!response.ok) {
    throw new Error(
      `Creatomate 템플릿 조회 실패: ${response.status} ${await response.text()}`,
    );
  }

  return (await response.json()) as CreatomateTemplate[];
}

export async function getCreatomateTemplate(
  id: string,
): Promise<CreatomateTemplateDetail | null> {
  const response = await requestCreatomate(
    `/v1/templates/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );

  // 존재하지 않는 id는 404, UUID 형식이 아닌 id는 400으로 응답한다.
  if (response.status === 404 || response.status === 400) return null;

  if (!response.ok) {
    throw new Error(
      `Creatomate 템플릿 상세 조회 실패: ${response.status} ${await response.text()}`,
    );
  }

  return (await response.json()) as CreatomateTemplateDetail;
}

// render 객체 중 사용하는 필드. status: planned | waiting | transcribing | rendering | succeeded | failed
export type CreatomateRender = {
  id: string;
  status: string;
  url?: string;
  error_message?: string;
};

// template_id 없이 RenderScript(source)를 그대로 보내 렌더를 요청한다. 즉시 202와 status: planned를 돌려준다.
export async function requestCreatomateSourceRender(
  source: Record<string, unknown>,
): Promise<CreatomateRender> {
  const response = await requestCreatomate("/v2/renders", {
    method: "POST",
    body: JSON.stringify(source),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Creatomate 렌더 요청 실패: ${response.status} ${await response.text()}`,
    );
  }

  return (await response.json()) as CreatomateRender;
}

export async function getCreatomateRender(
  renderId: string,
): Promise<CreatomateRender> {
  const response = await requestCreatomate(
    `/v2/renders/${encodeURIComponent(renderId)}`,
    { cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(
      `Creatomate 렌더 조회 실패: ${response.status} ${await response.text()}`,
    );
  }

  return (await response.json()) as CreatomateRender;
}
