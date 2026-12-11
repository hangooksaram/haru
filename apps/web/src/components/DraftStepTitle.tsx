import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

type Props = {
  title: string;
  description: string;
  // 핵심 구절은 <strong>으로 감싸 강조한다.
  notice?: ReactNode;
  progress?: { filled: number; total: number };
  action?: ReactNode;
  sticky?: boolean;
};

// 시안·결제 스텝 본문 상단의 제목과 안내 문구. progress가 있으면 제목 옆에 채운 수/전체 수를 보여준다.
// notice가 있으면 설명 아래에 안내 줄을 보여준다.
// sticky면 제목·설명·안내 줄을 스텝 바 아래에 고정한다. sticky는 부모 박스 안에서만 동작하므로
// 본문 영역의 직속 자식으로 렌더링한다.
export function DraftStepTitle({
  title,
  description,
  notice,
  progress,
  action,
  sticky,
}: Props) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        // 그리드 간격(16px)만큼 끌어올리고 그만큼 위 여백을 채워, 스크롤 전후 제목 위치가 같고 틈으로 내용이 비치지 않게 한다.
        sticky && "bg-background sticky top-32 z-30 -mt-4 pt-4 pb-3",
      )}
    >
      <div className="flex items-center gap-4">
        <div className="flex items-baseline gap-2">
          <h2 className="text-xl font-bold">{title}</h2>
          {progress && (
            <span className="text-muted-foreground text-base tabular-nums">
              <strong className="text-foreground">
                {progress.filled}
              </strong>{" "}
              / {progress.total}
            </span>
          )}
        </div>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <p className="text-muted-foreground text-sm">{description}</p>
      {notice && (
        <p className="bg-muted text-muted-foreground [&_strong]:text-foreground mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm [&_strong]:font-medium">
          <Info className="text-muted-foreground size-4 shrink-0" />
          {notice}
        </p>
      )}
    </div>
  );
}
