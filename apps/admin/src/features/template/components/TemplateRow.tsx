"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { TemplateActiveToggle } from "@/features/template/components/TemplateActiveToggle";
import { TemplatePriceInput } from "@/features/template/components/TemplatePriceInput";
import { TemplateSummaryInput } from "@/features/template/components/TemplateSummaryInput";
import { TemplateUploadForm } from "@/features/template/components/TemplateUploadForm";
import { ThumbnailRefreshButton } from "@/features/template/components/ThumbnailRefreshButton";
import type { Template } from "@/features/template/types";

type Props = { template: Template };

export function TemplateRow({ template }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const ExpandIcon = expanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <>
      <TableRow>
        <TableCell>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center gap-1 text-left"
          >
            <ExpandIcon className="text-muted-foreground size-4 shrink-0" />
            {template.name}
          </button>
        </TableCell>
        <TableCell>
          {new Date(template.createdAt).toLocaleDateString("ko-KR")}
        </TableCell>
        <TableCell>
          <TemplatePriceInput templateId={template.id} price={template.price} />
        </TableCell>
        <TableCell>
          <div className="flex flex-col gap-1">
            <TemplateSummaryInput
              templateId={template.id}
              lang="ko"
              value={template.summary?.ko ?? ""}
            />
            <TemplateSummaryInput
              templateId={template.id}
              lang="en"
              value={template.summary?.en ?? ""}
            />
          </div>
        </TableCell>
        <TableCell>
          <TemplateActiveToggle
            templateId={template.id}
            isActive={template.isActive}
          />
        </TableCell>
        <TableCell>
          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsUpdating((prev) => !prev)}
            >
              {isUpdating ? "닫기" : "업데이트"}
            </Button>
            {/* 썸네일 갱신은 아직 Creatomate로 만들어 예전 템플릿에서만 동작한다. */}
            {template.storagePath === null ? (
              <ThumbnailRefreshButton
                templateId={template.id}
                snapshotTime={template.snapshotTime}
              />
            ) : null}
          </div>
        </TableCell>
      </TableRow>
      {isUpdating ? (
        <TableRow>
          <TableCell colSpan={6} className="whitespace-normal">
            <TemplateUploadForm templateId={template.id} />
          </TableCell>
        </TableRow>
      ) : null}
      {expanded ? (
        <TableRow>
          <TableCell colSpan={6}>
            <pre className="bg-muted max-h-96 overflow-auto rounded-md p-3 text-xs">
              {JSON.stringify(
                {
                  tags: template.tags,
                  updatedAt: template.updatedAt,
                  elements: template.elements,
                  duration: template.duration,
                  snapshotTime: template.snapshotTime,
                  aspectRatio: template.aspectRatio,
                  storagePath: template.storagePath,
                  summary: template.summary,
                },
                null,
                2,
              )}
            </pre>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
