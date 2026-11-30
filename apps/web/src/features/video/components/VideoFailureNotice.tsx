import { CONTACT_EMAIL } from "@/features/video/constants";

type Props = {
  // 개발 환경에서만 값이 있다.
  errorMessage: string | null;
};

export function VideoFailureNotice({ errorMessage }: Props) {
  return (
    <div className="flex flex-col gap-1.5 text-xs">
      <p className="text-muted-foreground">
        영상 제작에 실패했습니다.{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
          {CONTACT_EMAIL}
        </a>
        로 문의해 주세요.
      </p>
      {errorMessage && (
        <pre className="bg-muted overflow-x-auto rounded-md p-2 whitespace-pre-wrap">
          {errorMessage}
        </pre>
      )}
    </div>
  );
}
