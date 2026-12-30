import { parseTemplateEdits } from "@/features/template/lib/parseTemplateEdits";
import { editCheckedTemplate } from "@/features/template/service/check-template";

// 검사한 템플릿에서 선언에 적힌 값을 고치고 다시 검사한다.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ checkId: string }> },
) {
  const { checkId } = await params;
  const edits = parseTemplateEdits(await request.json().catch(() => null));
  if (!edits) {
    return Response.json(
      { success: false, message: "수정할 값의 형식이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  const result = await editCheckedTemplate(checkId, edits);
  return Response.json(result, { status: result.success ? 200 : 422 });
}
