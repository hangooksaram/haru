import { randomUUID } from "node:crypto";
import { join } from "node:path";

import { renderLocally } from "@haru/video-engine/server";

import type { PocTemplateId } from "../lib/pocTemplates";
import type { RenderStatus, TemplateValues } from "../types";

type RenderJob = {
  templateId: PocTemplateId;
  status: RenderStatus;
  video?: Buffer;
};

const TEMPLATES_DIR = join(process.cwd(), "public/templates");

// 개발 서버가 코드를 다시 불러오거나 API마다 따로 묶어도 같은 목록을 쓰도록 globalThis에 둔다.
const globalForJobs = globalThis as typeof globalThis & {
  pocRenderJobs?: Map<string, RenderJob>;
};
const jobs = (globalForJobs.pocRenderJobs ??= new Map<string, RenderJob>());

/** 렌더를 시작하고 끝나기를 기다리지 않고 작업 번호를 돌려준다. 서버를 재시작하면 작업은 사라진다. */
export function startRenderJob(
  templateId: PocTemplateId,
  texts: TemplateValues,
  photoUrls: Record<string, string>,
) {
  // 완성 영상이 메모리에 쌓이지 않도록 끝난 작업을 비운다.
  for (const [id, { status }] of jobs) {
    if (status !== "rendering") jobs.delete(id);
  }

  const jobId = randomUUID();
  jobs.set(jobId, { templateId, status: "rendering" });

  renderLocally({
    templateDir: join(TEMPLATES_DIR, templateId),
    texts,
    photoUrls,
  })
    .then((video) => {
      jobs.set(jobId, { templateId, status: "completed", video });
    })
    .catch((error: unknown) => {
      console.error("PoC 렌더 실패", error);
      jobs.set(jobId, { templateId, status: "failed" });
    });

  return jobId;
}

export function getRenderJob(jobId: string) {
  return jobs.get(jobId);
}
