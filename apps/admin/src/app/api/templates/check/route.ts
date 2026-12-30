import { checkTemplate } from "@/features/template/service/check-template";

// 요청 본문은 템플릿 zip 파일 그대로다.
export async function POST(request: Request) {
  const zip = new Uint8Array(await request.arrayBuffer());
  const result = await checkTemplate(zip);
  return Response.json(result, { status: result.success ? 200 : 422 });
}
