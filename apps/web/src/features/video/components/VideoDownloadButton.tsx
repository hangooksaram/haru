import { Button } from "@/components/ui/button";

type Props = {
  videoUrl: string;
};

export function VideoDownloadButton({ videoUrl }: Props) {
  return (
    <Button asChild variant="outline" size="sm">
      {/* 저장소가 다른 도메인이라 download 속성은 무시된다. 파일에 Content-Disposition: attachment를 지정해 두었다. */}
      <a href={videoUrl} download>
        다운로드
      </a>
    </Button>
  );
}
