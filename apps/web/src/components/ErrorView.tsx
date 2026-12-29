import { Button } from "@/components/ui/button";

type Props = {
  onRetry: () => void;
};

export function ErrorView({ onRetry }: Props) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-6 px-5 py-20 text-center">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">
        문제가 발생했습니다
      </h1>
      <p className="text-muted-foreground text-sm">
        잠시 후 다시 시도해 주세요.
      </p>
      <Button size="lg" onClick={onRetry}>
        다시 시도하기
      </Button>
    </main>
  );
}
