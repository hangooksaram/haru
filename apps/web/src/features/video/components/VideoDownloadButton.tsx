import { Button } from "@/components/ui/button";

import type { ComponentProps } from "react";

type Props = {
  videoUrl: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
};

export function VideoDownloadButton({
  videoUrl,
  variant = "outline",
  size = "sm",
}: Props) {
  return (
    <Button asChild variant={variant} size={size}>
      {/* 저장소가 다른 도메인이라 download 속성은 무시된다. 파일에 Content-Disposition: attachment를 지정해 두었다. */}
      <a href={videoUrl} download>
        다운로드
      </a>
    </Button>
  );
}
