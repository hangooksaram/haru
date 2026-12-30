import { connection } from "next/server";

import { EnvironmentBadge } from "@/components/EnvironmentBadge";
import { ResetDatabaseButton } from "@/features/debug/components/ResetDatabaseButton";
import { TemplateList } from "@/features/template/components/TemplateList";
import { TemplateUploadForm } from "@/features/template/components/TemplateUploadForm";
import { getTemplates } from "@/features/template/service/get-templates";

export default async function AdminTemplatesPage() {
  // 빌드할 때 만들어 두지 않고 열 때마다 DB에서 읽는다.
  await connection();
  const templates = await getTemplates();

  return (
    <div className="mx-auto max-w-5xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">템플릿</h1>
            <EnvironmentBadge />
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            템플릿 zip을 검사한 뒤 등록하거나 업데이트합니다.
          </p>
        </div>
        <ResetDatabaseButton />
      </div>
      <section className="mt-6 rounded-lg border p-4">
        <h2 className="mb-3 text-sm font-medium">새 템플릿 등록</h2>
        <TemplateUploadForm />
      </section>
      <TemplateList templates={templates} />
    </div>
  );
}
