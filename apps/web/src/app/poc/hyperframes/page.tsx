import { notFound } from "next/navigation";

import { HyperframesPoc } from "@/features/poc/components/HyperframesPoc";

export default function HyperframesPocPage() {
  // PoC 화면이라 배포 환경에서는 열리지 않게 한다.
  if (process.env.NODE_ENV !== "development") notFound();

  return <HyperframesPoc templateSrc="/templates/poc/index.html" />;
}
