import { Skeleton } from "@/components/ui/skeleton";

// 시안 스텝 진입 중(라우트 이동, 이어갈 단계 조회, 시안 생성·조회)에 보여주는 공용 스켈레톤.
// 어느 스텝으로 들어갈지 모르는 구간에서도 쓰므로 스텝바 + 제목 + 입력칸 형태로만 그린다.
// 에디터 그리드 안팎 어디서든 같은 위치에 그려지도록 그리드 전체 폭을 차지한다.
export function DraftStepSkeleton() {
  return (
    <div className="flex flex-col gap-4 md:col-span-full" aria-busy="true">
      <div className="flex h-16 items-center gap-4 border-b">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="ml-auto h-11 w-36" />
      </div>

      <div className="flex max-w-xl flex-col">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="mt-1 h-5 w-56" />
        <div className="mt-8 flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-[8rem_1fr] sm:items-center"
            >
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-9" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
