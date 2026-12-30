import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { editHtml } from "./editTemplate";
import { readDeclaredFields, readInputFields } from "./readInputFields";

const HTML = `<!doctype html>
<!-- <div data-old="1"> -->
<html lang="ko" data-composition-variables='[
  {"id":"info_name","type":"string","label":"이름","default":"민수","maxLength":6},
  {"id":"date_wedding","type":"string","label":"예식 날짜","default":"2027년 5월 22일 토요일"},
  {"id":"dating_1","type":"image","label":"카페","default":"a.jpg","ratio":1.5},
  {"id":"dating_2","type":"image","label":"공원","default":"b.jpg","ratio":0.75},
  {"id":"caption_1","type":"string","label":"인사","default":"안녕","maxLength":1}
]'>
<body><div data-composition-id="main" data-duration="10"><p data-var-text="info_name">민수</p>
<p data-var-text="date_wedding"></p><p data-var-text="caption_1"></p>
<img data-var-src="dating_1"><img data-var-src="dating_2"></div>
<script>const a = 1 < 2 && "x>y";</script></body></html>`;

function parse(html: string) {
  return parseHTML(html).document;
}

function edit(change: (id: string) => object, snapshotTime: number | null = 3) {
  const fields = readDeclaredFields(parse(HTML)).map((field) => ({
    ...field,
    ...change(field.id),
  }));
  return editHtml(HTML, { fields, snapshotTime });
}

describe("등록하기 전에 선언 고치기", () => {
  it("고친 값으로 검사를 통과하고, 기본정보의 최대 글자 수는 지운다", () => {
    const edited = edit((id) => {
      if (id.startsWith("dating")) return { label: "연애 사진" };
      if (id === "date_wedding") return { defaultValue: "2027년 5월 22일" };
      if (id === "caption_1") return { maxLength: 5 };
      return {};
    });

    expect(readInputFields(parse(HTML)).violations).not.toEqual([]);
    expect(readInputFields(parse(edited))).toMatchObject({
      violations: [],
      inputFields: [
        { id: "info_name", kind: "info" },
        { id: "date_wedding", defaultValue: "2027년 5월 22일" },
        { id: "dating_1", label: "연애 사진", ratio: 1.5 },
        { id: "dating_2", label: "연애 사진", ratio: 0.75 },
        { id: "caption_1", maxLength: 5 },
      ],
    });
  });

  it("선언과 썸네일 시점 밖의 HTML은 그대로 둔다", () => {
    const strip = (html: string) =>
      html
        .replace(/data-composition-variables='[^']*'/, "")
        .replace(" data-snapshot-time='3'", "");
    expect(strip(edit(() => ({})))).toBe(strip(HTML));
  });

  it("따옴표와 특수문자가 있는 값도 그대로 저장한다", () => {
    const label = `엄마의 '사랑' & "$&" <3`;
    const edited = edit((id) => (id === "info_name" ? { label } : {}));
    expect(readDeclaredFields(parse(edited))[0]?.label).toBe(label);
  });

  it("고를 수 없는 형식의 날짜에는 고를 수 있는 형식을 제안한다", () => {
    const date = readDeclaredFields(parse(HTML))[1];
    expect(date?.suggestedDefault).toBe("2027년 5월 22일");
  });
});
