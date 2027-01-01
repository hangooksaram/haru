import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { parseHTML } from "linkedom";

import {
  DECLARATION,
  parseDeclaration,
  readDeclaredFields,
} from "./readInputFields";

import type { FieldEdit, TemplateEdits } from "../types";

const ATTRIBUTES = `(?:[^>"']|"[^"]*"|'[^']*')*`;
const HTML_TAG = new RegExp(`<html\\b${ATTRIBUTES}>`, "i");
const ROOT_TAG = new RegExp(
  `<[a-z][a-z0-9-]*\\b${ATTRIBUTES}\\sdata-composition-id\\s*=${ATTRIBUTES}>`,
  "i",
);

function parse(html: string) {
  return parseHTML(html).document;
}

/** 태그 하나에서 속성 값만 바꾼다. 속성이 없으면 끝에 넣는다. */
function setAttribute(tag: string, name: string, value: string) {
  const escaped = value.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
  const attribute = `${name}='${escaped}'`;
  const pattern = new RegExp(`(\\s)${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`, "i");

  // 값에 $가 있어도 그대로 들어가도록 함수로 바꾼다.
  return pattern.test(tag)
    ? tag.replace(pattern, (_, space: string) => space + attribute)
    : tag.replace(/\s*\/?>$/, (end) => ` ${attribute}${end.trim()}`);
}

function editVariable(
  variable: Record<string, unknown>,
  kind: string | null,
  { label, defaultValue, maxLength }: FieldEdit,
) {
  const edited: Record<string, unknown> = { ...variable, label };
  // 사진과 클립의 기본값은 파일 경로라 여기서 바꾸지 않는다.
  if (kind !== "photo" && kind !== "clip") edited.default = defaultValue;

  // 최대 글자 수는 자막에만 적는다. 종류를 알 수 없는 항목은 건드리지 않는다.
  if (kind === "caption" && maxLength !== null) edited.maxLength = maxLength;
  else if (kind !== null) delete edited.maxLength;
  return edited;
}

/** 선언과 썸네일 시점만 바꾸고 나머지 HTML은 그대로 둔다. */
export function editHtml(
  html: string,
  { fields, snapshotTime }: TemplateEdits,
) {
  const document = parse(html);
  const variables = parseDeclaration(document);
  let edited = html;

  if (typeof variables !== "string" && fields.length > 0) {
    const kinds = new Map(
      readDeclaredFields(document).map(({ index, kind }) => [index, kind]),
    );
    const edits = new Map(fields.map((field) => [field.index, field]));
    const lines = variables.map((variable, index) => {
      const edit = edits.get(index);
      const kind = kinds.get(index);
      return JSON.stringify(
        edit && kind !== undefined
          ? editVariable(variable as Record<string, unknown>, kind, edit)
          : variable,
      );
    });
    const declaration = `[\n    ${lines.join(",\n    ")}\n  ]`;

    edited = edited.replace(HTML_TAG, (tag) =>
      setAttribute(tag, DECLARATION, declaration),
    );
    // 주석이나 스크립트에 적힌 태그를 잘못 고치지 않았는지 다시 읽어 확인한다.
    if (
      parse(edited).documentElement.getAttribute(DECLARATION) !== declaration
    ) {
      throw new Error("입력 항목 선언을 고치지 못했습니다.");
    }
  }

  if (snapshotTime !== null) {
    const value = String(snapshotTime);
    edited = edited.replace(ROOT_TAG, (tag) =>
      setAttribute(tag, "data-snapshot-time", value),
    );
    const root = parse(edited).querySelector("[data-composition-id]");
    if (root?.getAttribute("data-snapshot-time") !== value) {
      throw new Error("썸네일 시점을 고치지 못했습니다.");
    }
  }
  return edited;
}

/** 템플릿 폴더의 index.html에서 선언에 적힌 값을 고친다. */
export async function editTemplate(templateDir: string, edits: TemplateEdits) {
  const path = join(templateDir, "index.html");
  await writeFile(path, editHtml(await readFile(path, "utf8"), edits));
}
