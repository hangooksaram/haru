import { readFile } from "node:fs/promises";

import { findCheckedTemplate } from "@/features/template/service/checked-template";

// 검사를 통과한 zip을 내려준다. 어드민에서 고친 값도 들어 있다.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ checkId: string }> },
) {
  const { checkId } = await params;
  const checked = await findCheckedTemplate(checkId);
  if (!checked) {
    return new Response("검사를 통과한 파일을 찾을 수 없습니다.", {
      status: 404,
    });
  }

  return new Response(
    await readFile(/* turbopackIgnore: true */ checked.zipPath),
    {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="template.zip"',
      },
    },
  );
}
