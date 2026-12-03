type Props = {
  id: string;
  count?: string;
};

// 자막 입력칸 바로 아래 안내 줄. 글자 수가 없는 칸도 높이를 맞추도록 항상 한 줄을 확보한다.
// 글자 수는 오른쪽에 둔다. 입력칸의 aria-describedby로 이 id를 연결한다.
export function DraftFieldHint({ id, count }: Props) {
  return (
    <p
      id={id}
      className="text-muted-foreground flex h-5 items-center justify-end text-sm font-normal tabular-nums"
    >
      {count}
    </p>
  );
}
