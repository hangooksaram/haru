import { CheckIcon, MinusIcon, XIcon } from "lucide-react";

import type {
  TemplateCheck,
  TemplateCheckName,
  TemplateViolation,
} from "@haru/video-engine/types";

type Props = {
  checks: TemplateCheck[];
  /** 입력칸 옆에 이미 보여주는 위반이면 true를 돌려준다. */
  isShownInEditor: (violation: TemplateViolation) => boolean;
  /** 검사 항목 아래에 고칠 수 있는 입력칸을 넣는다. */
  renderEditor: (name: TemplateCheckName) => React.ReactNode;
};

const CHECK_LABEL: Record<TemplateCheckName, string> = {
  folder: "폴더 구성과 크기",
  references: "파일 참조",
  aspectRatio: "화면 비율",
  inputFields: "입력 항목 표기",
  timing: "영상 길이와 썸네일 시점",
  official: "공식 검사",
};

function CheckStatusIcon({ status }: Pick<TemplateCheck, "status">) {
  if (status === "passed") {
    return <CheckIcon aria-label="통과" className="size-4 text-green-600" />;
  }
  if (status === "failed") {
    return <XIcon aria-label="실패" className="text-destructive size-4" />;
  }
  return (
    <MinusIcon
      aria-label="검사하지 않음"
      className="text-muted-foreground size-4"
    />
  );
}

export function TemplateCheckList({
  checks,
  isShownInEditor,
  renderEditor,
}: Props) {
  return (
    <ul className="space-y-2 text-sm">
      {checks.map(({ name, status, violations }) => {
        const listed = violations.filter(
          (violation) => name !== "inputFields" || !isShownInEditor(violation),
        );

        return (
          <li key={name}>
            <div className="flex items-center gap-2">
              <CheckStatusIcon status={status} />
              {CHECK_LABEL[name]}
              {status === "skipped" ? (
                <span className="text-muted-foreground text-xs">
                  앞 항목을 모두 통과하면 검사합니다
                </span>
              ) : null}
            </div>
            {listed.length > 0 ? (
              <ul className="text-destructive mt-1 ml-6 space-y-1 text-xs">
                {listed.map(({ target, reason }, index) => (
                  <li key={index} className="break-words">
                    {target ? <code className="mr-1.5">{target}</code> : null}
                    {reason}
                  </li>
                ))}
              </ul>
            ) : null}
            {renderEditor(name)}
          </li>
        );
      })}
    </ul>
  );
}
