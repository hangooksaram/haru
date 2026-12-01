import { refreshTemplateThumbnail } from "@/features/template/service/template-thumbnail-refresh";

// 요청 안에서 렌더를 최대 60초 기다리므로 함수 실행 시간 제한을 그보다 넉넉히 둔다.
export const maxDuration = 70;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const result = await refreshTemplateThumbnail(id);
  return Response.json(result, { status: result.success ? 200 : 422 });
}
