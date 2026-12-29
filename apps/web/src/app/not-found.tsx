import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 px-5 py-20 text-center">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">
        페이지를 찾을 수 없습니다
      </h1>
      <p className="text-muted-foreground text-sm">
        주소가 바뀌었거나 삭제된 페이지입니다.
      </p>
      <Button asChild size="lg">
        <Link href="/">홈으로</Link>
      </Button>
    </main>
  );
}
