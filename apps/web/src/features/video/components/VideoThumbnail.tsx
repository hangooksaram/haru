import { getPlaceholderBgClass } from "@/features/template/lib/getPlaceholderBgClass";
import { cn } from "@/lib/utils";

type Props = {
  templateId: string;
  // 템플릿 썸네일 URL. 없으면(null) id로 정한 배경색을 대신 보여준다.
  thumbnailUrl: string | null;
  children?: React.ReactNode;
};

export function VideoThumbnail({ templateId, thumbnailUrl, children }: Props) {
  return (
    <div
      className={cn(
        "relative flex aspect-3/4 items-end overflow-hidden rounded-2xl",
        getPlaceholderBgClass(templateId),
      )}
    >
      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {children && <div className="relative">{children}</div>}
    </div>
  );
}
