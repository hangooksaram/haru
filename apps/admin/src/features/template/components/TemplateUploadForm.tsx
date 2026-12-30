"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TemplateCheckEditor } from "@/features/template/components/TemplateCheckEditor";
import { TemplateCheckList } from "@/features/template/components/TemplateCheckList";
import { useTemplateUpload } from "@/features/template/hooks/useTemplateUpload";

type Props = {
  /** 있으면 이 템플릿을 업데이트하고, 없으면 새로 등록한다. */
  templateId?: string;
};

export function TemplateUploadForm({ templateId }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  // 저장하지 않은 수정이 있는 검사 결과의 번호
  const [dirtyCheck, setDirtyCheck] = useState<number | null>(null);
  const [hasEdited, setHasEdited] = useState(false);
  const {
    checked,
    checkCount,
    message,
    isChecking,
    isRegistering,
    check,
    edit,
    register,
  } = useTemplateUpload(templateId);
  const isUpdate = templateId !== undefined;
  const isBusy = isChecking || isRegistering;
  const hasName = isUpdate || name.trim() !== "";
  const isDirty = dirtyCheck === checkCount;
  const isPassed = checked?.isPassed === true && !isDirty;

  async function handleSubmit() {
    const isSuccess = await register(name);
    if (!isSuccess) return;

    setName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip"
          aria-label="템플릿 zip"
          className="max-w-sm"
          disabled={isBusy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setHasEdited(false);
            void check(file);
          }}
          // 고친 zip을 같은 이름으로 다시 골라도 검사하도록 이전 선택을 비운다.
          onClick={(event) => {
            event.currentTarget.value = "";
          }}
        />
        {isUpdate ? null : (
          <Input
            value={name}
            placeholder="템플릿 이름"
            aria-label="템플릿 이름"
            className="max-w-xs"
            disabled={isRegistering}
            onChange={(event) => setName(event.target.value)}
          />
        )}
        <Button
          disabled={!isPassed || !hasName || isBusy}
          onClick={() => void handleSubmit()}
        >
          {isRegistering ? "저장 중..." : isUpdate ? "업데이트" : "등록"}
        </Button>
      </div>
      {isChecking ? (
        <p className="text-muted-foreground text-sm">
          검사 중입니다. 공식 검사까지 하면 1분 정도 걸릴 수 있습니다.
        </p>
      ) : null}
      {message ? <p className="text-sm">{message}</p> : null}
      {checked && isPassed && hasEdited && !isBusy ? (
        <div className="bg-muted flex items-center gap-3 rounded-md p-3 text-sm">
          <p>
            고친 내용은 원본 zip에 반영되지 않습니다. 다음에는 이 파일을
            사용하세요.
          </p>
          <Button asChild size="sm" variant="outline">
            <a href={`/api/templates/check/${checked.checkId}/zip`} download>
              수정된 zip 내려받기
            </a>
          </Button>
        </div>
      ) : null}
      {checked?.editable ? (
        <TemplateCheckEditor
          // 검사할 때마다 입력칸을 새 결과로 다시 채운다.
          key={checkCount}
          checks={checked.checks}
          editable={checked.editable}
          disabled={isBusy}
          onDirty={() => setDirtyCheck(checkCount)}
          onSave={(edits) => {
            setHasEdited(true);
            void edit(edits);
          }}
        />
      ) : null}
      {checked && !checked.editable ? (
        <TemplateCheckList
          checks={checked.checks}
          isShownInEditor={() => false}
          renderEditor={() => null}
        />
      ) : null}
    </div>
  );
}
