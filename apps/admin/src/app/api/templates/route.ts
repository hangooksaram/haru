import { registerTemplate } from "@/features/template/service/register-template";

function badRequest(message: string) {
  return Response.json(
    { success: false, step: "validate", message },
    { status: 400 },
  );
}

// templateId가 있으면 업데이트, 없으면 새로 등록한다.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const checkId = typeof body?.checkId === "string" ? body.checkId : "";
  if (!checkId) return badRequest("checkId가 필요합니다.");

  let result;
  if (body.templateId !== undefined) {
    if (typeof body.templateId !== "string" || !body.templateId) {
      return badRequest("templateId가 올바르지 않습니다.");
    }
    result = await registerTemplate({ checkId, templateId: body.templateId });
  } else {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) return badRequest("템플릿 이름을 입력해 주세요.");
    result = await registerTemplate({ checkId, name });
  }

  return Response.json(result, { status: result.success ? 200 : 422 });
}
