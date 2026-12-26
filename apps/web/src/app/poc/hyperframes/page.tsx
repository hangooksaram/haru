import { notFound } from "next/navigation";

import { HyperframesPoc } from "@/features/poc/components/HyperframesPoc";
import { isPocTemplateId } from "@/features/poc/lib/pocTemplates";

type Props = { searchParams: Promise<{ template?: string | string[] }> };

export default async function HyperframesPocPage({ searchParams }: Props) {
  // PoC 화면이라 배포 환경에서는 열리지 않게 한다.
  if (process.env.NODE_ENV !== "development") notFound();

  const { template } = await searchParams;
  const templateId = isPocTemplateId(template) ? template : "poc-effects";

  // key를 바꿔 템플릿마다 폼과 미리보기를 새로 만든다.
  return <HyperframesPoc key={templateId} templateId={templateId} />;
}
