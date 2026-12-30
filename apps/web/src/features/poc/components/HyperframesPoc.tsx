"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";

import { useRenderStatus } from "../hooks/useRenderStatus";
import { useStartRender } from "../hooks/useStartRender";
import { applyTemplateValue } from "../lib/applyTemplateValue";
import { downloadBlob } from "../lib/downloadBlob";
import { findVariableTime } from "../lib/findVariableTime";
import { parseTemplateVariables } from "../lib/parseTemplateVariables";
import { POC_TEMPLATES } from "../lib/pocTemplates";
import { TemplateVariableField } from "./TemplateVariableField";

import type { HyperframesPlayer } from "@hyperframes/player";
import type { PocTemplateId } from "../lib/pocTemplates";
import type { TemplateValues, TemplateVariable } from "../types";

type Props = { templateId: PocTemplateId };

// 외부 CDN 대신 haru가 제공하는 실행 코드. @hyperframes/player 버전을 바꾸면 파일과 경로도 함께 바꾼다.
const HYPERFRAMES_RUNTIME_SRC =
  "/hyperframes/0.10.58/hyperframe.runtime.iife.js";

export function HyperframesPoc({ templateId }: Props) {
  const playerRef = useRef<HyperframesPlayer>(null);
  const [variables, setVariables] = useState<TemplateVariable[]>([]);
  const [values, setValues] = useState<TemplateValues>({});
  // 미리보기의 blob URL은 렌더할 때 열 수 없어, 고른 사진 파일을 따로 보관한다.
  const [imageFiles, setImageFiles] = useState<Record<string, File>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    mutate: startRender,
    data: jobId,
    isPending: isStarting,
    isError: isStartFailed,
  } = useStartRender();
  const { data: renderStatus } = useRenderStatus(jobId);

  const isRenderFailed = isStartFailed || renderStatus === "failed";
  const isRendering =
    isStarting ||
    (jobId !== undefined &&
      renderStatus !== "completed" &&
      renderStatus !== "failed");

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const handleReady = () => {
      const templateDocument = player.iframeElement.contentDocument;
      if (!templateDocument) return;

      const parsed = parseTemplateVariables(templateDocument);
      setVariables(parsed);
      setValues(
        Object.fromEntries(
          parsed.map(({ id, default: value }) => [id, String(value ?? "")]),
        ),
      );
    };
    const handleError = () => setErrorMessage("템플릿을 불러오지 못했습니다.");

    player.addEventListener("ready", handleReady);
    player.addEventListener("error", handleError);
    // 브라우저 전용 웹 컴포넌트라 서버 렌더링에서 제외하고, 이벤트를 연결한 뒤 등록한다.
    import("@hyperframes/player").catch(handleError);

    return () => {
      player.removeEventListener("ready", handleReady);
      player.removeEventListener("error", handleError);
    };
  }, []);

  useEffect(() => {
    if (!jobId || renderStatus !== "completed") return;
    // 첨부 파일 응답이라 화면은 이동하지 않고 다운로드만 시작된다.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 페이지 이동이 아니라 파일 다운로드다
    window.location.assign(`/api/poc/render/${jobId}/video`);
  }, [jobId, renderStatus]);

  const changeValue = (variableId: string, value: string) => {
    const templateDocument = playerRef.current?.iframeElement.contentDocument;
    if (!templateDocument) return;

    applyTemplateValue(templateDocument, variableId, value);
    setValues((previous) => ({ ...previous, [variableId]: value }));
  };

  const showVariable = (variableId: string) => {
    const player = playerRef.current;
    const templateDocument = player?.iframeElement.contentDocument;
    if (!player || !templateDocument) return;

    const time = findVariableTime(templateDocument, variableId);
    // seek는 해당 시점으로 이동한 뒤 멈춘다.
    if (time !== null) player.seek(time);
  };

  const changeImage = (variableId: string, file: File) => {
    const previousUrl = values[variableId];
    changeValue(variableId, URL.createObjectURL(file));
    setImageFiles((previous) => ({ ...previous, [variableId]: file }));
    if (previousUrl?.startsWith("blob:")) URL.revokeObjectURL(previousUrl);
  };

  const exportValues = () => {
    const imagePaths = Object.fromEntries(
      Object.entries(imageFiles).map(([id, file]) => [
        id,
        `assets/${file.name}`,
      ]),
    );
    const json = JSON.stringify({ ...values, ...imagePaths }, null, 2);
    downloadBlob("values.json", new Blob([json], { type: "application/json" }));
  };

  const renderVideo = () => {
    const formData = new FormData();
    formData.set("templateId", templateId);
    formData.set("values", JSON.stringify(values));
    Object.entries(imageFiles).forEach(([id, file]) => formData.set(id, file));

    startRender(formData);
  };

  return (
    <main className="mx-auto grid max-w-7xl grid-cols-[320px_1fr] items-start gap-8 p-8">
      <section className="flex flex-col gap-5">
        <h1 className="text-lg font-semibold">HyperFrames PoC</h1>
        <nav aria-label="템플릿 선택" className="flex flex-wrap gap-2">
          {POC_TEMPLATES.map(({ id, label }) => (
            <Link
              key={id}
              href={`/poc/hyperframes?template=${id}`}
              aria-current={id === templateId ? "page" : undefined}
              className={buttonVariants({
                variant: id === templateId ? "default" : "outline",
                size: "sm",
              })}
            >
              {label}
            </Link>
          ))}
        </nav>
        {errorMessage && (
          <p className="text-destructive text-sm">{errorMessage}</p>
        )}
        {isRenderFailed && (
          <p className="text-destructive text-sm">
            영상을 만들지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
        {variables.map((variable) => (
          <TemplateVariableField
            key={variable.id}
            variable={variable}
            value={values[variable.id] ?? ""}
            onInputClick={() => showVariable(variable.id)}
            onTextChange={(value) => changeValue(variable.id, value)}
            onImageSelect={(file) => changeImage(variable.id, file)}
          />
        ))}
        <Button
          disabled={variables.length === 0 || isRendering}
          onClick={renderVideo}
        >
          {isRendering ? "영상 만드는 중…" : "영상 만들기"}
        </Button>
        <Button
          variant="outline"
          disabled={variables.length === 0}
          onClick={exportValues}
        >
          값 내보내기
        </Button>
      </section>
      <hyperframes-player
        ref={playerRef}
        src={`/templates/${templateId}/index.html`}
        runtime-src={HYPERFRAMES_RUNTIME_SRC}
        controls
        className="block aspect-video w-full"
      />
    </main>
  );
}
