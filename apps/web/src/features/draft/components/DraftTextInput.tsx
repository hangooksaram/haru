import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = React.ComponentProps<typeof Input> & {
  selected?: boolean;
};

// 정책: 기본정보·자막 입력칸은 같은 스타일(크기, 기본 테두리, 포커스 테두리, 글꼴)로 노출한다.
// 웹에서 포커스·선택 시 1px 테두리에 안쪽 1px 링을 더해 2px로 보여준다. 테두리 두께를 바꾸면 글자가 밀려서 링으로 표현한다.
export function DraftTextInput({ selected, className, ...props }: Props) {
  return (
    <Input
      className={cn(
        "inset-ring-foreground aria-invalid:inset-ring-destructive h-9 transition-[border-color,box-shadow] duration-250 md:focus-visible:inset-ring-1",
        selected && "md:border-foreground md:inset-ring-1",
        className,
      )}
      {...props}
    />
  );
}
