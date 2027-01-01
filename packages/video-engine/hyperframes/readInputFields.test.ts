import { parseHTML } from "linkedom";
import { describe, expect, it } from "vitest";

import { readInputFields } from "./readInputFields";

type Variable = Record<string, unknown>;

const CAPTION = {
  id: "caption_1",
  type: "string",
  label: "여는 글",
  default: "늘 고마워요",
  maxLength: 10,
};
const INFO = {
  id: "info_groom-name",
  type: "string",
  label: "신랑 이름",
  default: "민수",
};
const DATE = {
  id: "date_wedding",
  type: "string",
  label: "예식 날짜",
  default: "2026년 5월 3일",
};
const PHOTO = {
  id: "groom-childhood_1",
  type: "image",
  label: "신랑 어릴 적 사진",
  default: "assets/a.jpg",
  ratio: 0.5625,
};

function bind({ id, type }: Variable) {
  return type === "image"
    ? `<img data-var-src="${String(id)}">`
    : `<p data-var-text="${String(id)}"></p>`;
}

function read(variables: Variable[], body = variables.map(bind).join("")) {
  const { document } = parseHTML(
    `<!doctype html><html><body>${body}</body></html>`,
  );
  document.documentElement.setAttribute(
    "data-composition-variables",
    JSON.stringify(variables),
  );
  return readInputFields(document);
}

function reasonsOf(variables: Variable[], body?: string) {
  return read(variables, body).violations.map(
    ({ target, reason }) => `${target}: ${reason}`,
  );
}

describe("입력 항목 읽기", () => {
  it("접두사와 type으로 자막, 기본정보, 날짜, 사진을 구분한다", () => {
    const { inputFields, violations } = read([CAPTION, INFO, DATE, PHOTO]);

    expect(violations).toEqual([]);
    expect(inputFields.map(({ kind }) => kind)).toEqual([
      "caption",
      "info",
      "date",
      "photo",
    ]);
  });

  it("사진 id에서 번호를 뺀 앞부분을 종류로 읽고 비율을 숫자로 저장한다", () => {
    expect(read([PHOTO]).inputFields[0]).toMatchObject({
      group: "groom-childhood",
      ratio: 0.5625,
    });
  });

  it("선언된 순서를 유지한다", () => {
    const second = { ...PHOTO, id: "groom-childhood_2" };
    expect(read([second, PHOTO]).inputFields.map(({ id }) => id)).toEqual([
      "groom-childhood_2",
      "groom-childhood_1",
    ]);
  });

  it("같은 기본정보를 여러 요소에 연결해도 하나로 읽는다", () => {
    const { inputFields, violations } = read([INFO], bind(INFO) + bind(INFO));
    expect(violations).toEqual([]);
    expect(inputFields).toHaveLength(1);
  });

  it("기본 문구의 연속된 공백은 하나로 합치고 앞뒤 공백은 그대로 둔다", () => {
    const { inputFields } = read([{ ...CAPTION, default: " 늘  고마워요 " }]);
    expect(inputFields[0]?.defaultValue).toBe(" 늘 고마워요 ");
  });
});

describe("표기 규칙 위반", () => {
  it("선언이 없거나 JSON이 깨졌으면 거부한다", () => {
    const { document } = parseHTML("<!doctype html><html></html>");
    expect(readInputFields(document).violations).toHaveLength(1);

    document.documentElement.setAttribute("data-composition-variables", "[{");
    expect(readInputFields(document).violations[0]?.reason).toContain("JSON");
  });

  it("한 항목이 어긴 이유를 모두 돌려준다", () => {
    const reasons = reasonsOf([{ id: "caption_1", type: "string" }]);
    expect(reasons).toEqual([
      "caption_1: label이 없습니다.",
      "caption_1: default가 없습니다.",
      "caption_1: maxLength가 없거나 양의 정수가 아닙니다.",
    ]);
  });

  it.each(["Caption_1", "caption_a", "title_1", "info_groom_name"])(
    "형식에 맞지 않는 텍스트 id를 거부한다: %s",
    (id) => {
      expect(reasonsOf([{ ...CAPTION, id }]).length).toBeGreaterThan(0);
    },
  );

  it.each(["groom", "caption_1"])(
    "형식에 맞지 않는 사진 id를 거부한다: %s",
    (id) => {
      expect(reasonsOf([{ ...PHOTO, id }]).length).toBeGreaterThan(0);
    },
  );

  it("id가 겹치면 거부한다", () => {
    expect(reasonsOf([CAPTION, CAPTION])).toContain(
      "caption_1: id가 겹칩니다.",
    );
  });

  it.each([undefined, 0, 1.5, "10"])(
    "최대 글자 수가 양의 정수가 아닌 자막을 거부한다: %s",
    (maxLength) => {
      expect(reasonsOf([{ ...CAPTION, maxLength }])).toHaveLength(1);
    },
  );

  it("기본 문구는 공백을 포함해 세고, 최대 글자 수를 넘으면 거부한다", () => {
    const text = { ...CAPTION, default: "가 나 다" };
    expect(reasonsOf([{ ...text, maxLength: 5 }])).toEqual([]);
    expect(reasonsOf([{ ...text, maxLength: 4 }])).toHaveLength(1);
  });

  it("기본값이 공백을 포함해 20자를 넘는 기본정보를 거부한다", () => {
    const text = `${"가".repeat(18)} 나`;
    expect(reasonsOf([{ ...INFO, default: text }])).toEqual([]);
    expect(reasonsOf([{ ...INFO, default: `${text}다` }])).toHaveLength(1);
  });

  it("기본정보와 날짜에 최대 글자 수를 적으면 거부한다", () => {
    expect(reasonsOf([{ ...INFO, maxLength: 6 }])).toHaveLength(1);
    expect(reasonsOf([{ ...DATE, maxLength: 20 }])).toHaveLength(1);
  });

  it.each(["2026.05.03", "2026. 5. 3.", "2026년 5월 3일", "05.03.2026"])(
    "유저가 고를 수 있는 날짜 형식을 허용한다: %s",
    (text) => {
      expect(reasonsOf([{ ...DATE, default: text }])).toEqual([]);
    },
  );

  it.each(["2027. 09. 18", "2027년 5월 22일 토요일", "2026.02.30"])(
    "유저가 고를 수 없는 날짜를 거부한다: %s",
    (text) => {
      expect(reasonsOf([{ ...DATE, default: text }])).toHaveLength(1);
    },
  );

  it("비율을 구하지 못한 사진을 거부한다", () => {
    expect(reasonsOf([{ ...PHOTO, ratio: undefined }])).toHaveLength(1);
  });

  it("같은 종류의 사진끼리 label이 다르면 거부한다", () => {
    const other = { ...PHOTO, id: "groom-childhood_2", label: "다른 이름" };
    expect(reasonsOf([PHOTO, other])[0]).toContain("groom-childhood:");
  });

  it("선언한 id와 연결한 id가 맞지 않으면 거부한다", () => {
    expect(reasonsOf([CAPTION], "")).toHaveLength(1);
    expect(reasonsOf([], bind(CAPTION))).toHaveLength(1);
  });

  it("사진을 <img>가 아닌 요소에 연결하면 거부한다", () => {
    expect(
      reasonsOf([PHOTO], `<div data-var-src="${PHOTO.id}"></div>`),
    ).toHaveLength(1);
  });
});
