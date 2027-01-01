import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { parseHTML } from "linkedom";

import { findFieldTimeViolations } from "./findFieldTimeViolations";
import { findReferenceViolations } from "./findReferenceViolations";
import { readAspectRatio, readTiming } from "./readComposition";
import { readDeclaredFields, readInputFields } from "./readInputFields";
import { runOfficialCheck } from "./runOfficialCheck";
import { listTemplateFiles } from "./templateFiles";
import { zipTemplate } from "./zipTemplate";

import type {
  EditableTemplate,
  TemplateCheck,
  TemplateCheckName,
  TemplateDetails,
  TemplateViolation,
} from "../types";

type TemplateInspection = {
  checks: TemplateCheck[];
  /** 검사한 파일을 모두 통과했을 때만 있다. zip은 검사한 파일 그대로 묶은 것이다. */
  passed: { details: TemplateDetails; zip: Uint8Array } | null;
  /** 등록하기 전에 고칠 수 있는 값. index.html이 없으면 null이다. */
  editable: EditableTemplate | null;
};

const MAX_ZIP_BYTES = 200 * 1024 * 1024;

function toCheck(
  name: TemplateCheckName,
  violations: TemplateViolation[],
): TemplateCheck {
  return {
    name,
    status: violations.length === 0 ? "passed" : "failed",
    violations,
  };
}

function toSkipped(name: TemplateCheckName): TemplateCheck {
  return { name, status: "skipped", violations: [] };
}

/** 템플릿 폴더가 등록 규칙을 지키는지 검사하고, 어긴 이유를 모두 돌려준다. */
export async function inspectTemplate(
  templateDir: string,
): Promise<TemplateInspection> {
  const files = await listTemplateFiles(templateDir);
  if (!files.includes("index.html")) {
    const skipped: TemplateCheckName[] = [
      "references",
      "aspectRatio",
      "inputFields",
      "timing",
      "official",
    ];
    return {
      checks: [
        toCheck("folder", [{ reason: "최상위에 index.html이 없습니다." }]),
        ...skipped.map(toSkipped),
      ],
      passed: null,
      editable: null,
    };
  }

  const zip = await zipTemplate(templateDir);
  const zipMegabytes = (zip.byteLength / 1024 / 1024).toFixed(1);
  const folderViolations =
    zip.byteLength > MAX_ZIP_BYTES
      ? [{ reason: `zip 크기가 ${zipMegabytes}MB로 200MB를 넘습니다.` }]
      : [];

  const { document } = parseHTML(
    await readFile(join(templateDir, "index.html"), "utf8"),
  );
  const cssFiles = await Promise.all(
    files
      .filter((path) => path.toLowerCase().endsWith(".css"))
      .map(async (path) => ({
        path,
        css: await readFile(join(templateDir, path), "utf8"),
      })),
  );

  const { inputFields, violations: inputFieldViolations } =
    readInputFields(document);
  const aspectRatio = readAspectRatio(document);
  const {
    duration,
    snapshotTime,
    violations: timingViolations,
  } = readTiming(document);
  const fileDefaults = inputFields
    .filter(({ kind }) => kind === "photo" || kind === "clip")
    .map(({ defaultValue }) => defaultValue);

  const checks = [
    toCheck("folder", folderViolations),
    toCheck(
      "references",
      findReferenceViolations(document, files, cssFiles, fileDefaults),
    ),
    toCheck(
      "aspectRatio",
      typeof aspectRatio === "string" ? [] : [aspectRatio],
    ),
    toCheck("inputFields", [
      ...inputFieldViolations,
      ...findFieldTimeViolations(document, duration),
    ]),
    toCheck("timing", timingViolations),
  ];
  // 오래 걸리는 검사라, 고치면서 여러 번 검사할 때 기다리지 않게 나머지를 통과한 뒤에만 실행한다.
  const isReady = checks.every(({ status }) => status === "passed");
  checks.push(
    isReady
      ? toCheck("official", await runOfficialCheck(templateDir))
      : toSkipped("official"),
  );
  const editable = {
    fields: readDeclaredFields(document),
    snapshotTime: Number.isFinite(snapshotTime) ? snapshotTime : null,
  };

  if (
    typeof aspectRatio !== "string" ||
    checks.some(({ status }) => status !== "passed")
  ) {
    return { checks, passed: null, editable };
  }
  return {
    checks,
    passed: {
      details: { inputFields, duration, snapshotTime, aspectRatio },
      zip,
    },
    editable,
  };
}
