import { zipTemplate } from "./zipTemplate";

import type { ProductionRequest, ProductionResult } from "../types";

const HEYGEN_API_URL = "https://api.heygen.com/v3";

// HeyGen 렌더 객체 중 사용하는 필드
type HeygenRender = {
  status: "queued" | "rendering" | "completed" | "failed";
  callback_id: string | null;
  video_url: string | null;
  failure_message: string | null;
  failure_code: string | null;
};

type HeygenUpload = {
  asset_id: string;
  upload_url: string;
  upload_headers: Record<string, string>;
};

async function callHeygen<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const apiKey = process.env.HEYGEN_API_KEY;
  if (!apiKey) {
    throw new Error("HEYGEN_API_KEY 환경변수가 설정되지 않았습니다.");
  }

  const response = await fetch(`${HEYGEN_API_URL}${path}`, {
    method,
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      `HeyGen 요청 실패: ${method} ${path} ${response.status} ${await response.text()}`,
    );
  }

  const { data } = (await response.json()) as { data: T };
  return data;
}

async function uploadTemplate(templateDir: string) {
  const zip = await zipTemplate(templateDir);
  const upload = await callHeygen<HeygenUpload>(
    "POST",
    "/assets/direct-uploads",
    {
      filename: "template.zip",
      content_type: "application/zip",
      size_bytes: zip.byteLength,
    },
  );

  // 임시 주소의 서명에 포함된 값이라 받은 헤더만 그대로 보낸다. (API 키를 넣지 않는다)
  const response = await fetch(upload.upload_url, {
    method: "PUT",
    headers: upload.upload_headers,
    body: new Blob([zip]),
  });
  if (!response.ok) {
    throw new Error(
      `HeyGen 템플릿 업로드 실패: ${response.status} ${await response.text()}`,
    );
  }

  await callHeygen("POST", `/assets/${upload.asset_id}/complete`, {});
  return upload.asset_id;
}

/** 영상 제작을 요청하고 외부 작업 번호를 돌려준다. 과금되는 요청이다. */
export async function requestProduction({
  videoId,
  templateDir,
  texts,
  photoUrls,
}: ProductionRequest) {
  const assetId = await uploadTemplate(templateDir);

  const { render_id } = await callHeygen<{ render_id: string }>(
    "POST",
    "/hyperframes/renders",
    {
      project: { type: "asset_id", asset_id: assetId },
      variables: { ...texts, ...photoUrls },
      // 템플릿에 없는 항목이 오면 렌더하지 않고 실패한다. 이 실패는 과금되지 않는다.
      strict_variables: true,
      callback_id: videoId,
    },
    // 24시간 안에 같은 videoId로 다시 요청하면 새로 렌더하지 않고 처음 응답을 돌려준다.
    { "Idempotency-Key": videoId },
  );
  return render_id;
}

/** 외부 작업 번호로 제작 결과를 조회한다. */
export async function getProductionResult(
  externalJobId: string,
): Promise<ProductionResult> {
  const render = await callHeygen<HeygenRender>(
    "GET",
    `/hyperframes/renders/${encodeURIComponent(externalJobId)}`,
  );
  const videoId = render.callback_id;
  if (!videoId) {
    throw new Error(`videoId가 없는 HeyGen 렌더입니다: ${externalJobId}`);
  }

  if (render.status === "failed") {
    const reason =
      render.failure_message ?? render.failure_code ?? "알 수 없는 오류";
    return { videoId, status: "failed", reason };
  }
  if (render.status === "completed") {
    if (!render.video_url) {
      throw new Error(`영상 주소가 없는 HeyGen 렌더입니다: ${externalJobId}`);
    }
    return { videoId, status: "completed", videoUrl: render.video_url };
  }
  return { videoId, status: "producing" };
}
