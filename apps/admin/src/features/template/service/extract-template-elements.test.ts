import { describe, expect, it } from "vitest";

import {
  extractTemplateElements,
  InvalidTemplateElementError,
} from "./extract-template-elements";

// 9:16 세로 영상
const CANVAS = { width: 1080, height: 1920 };

function photo(overrides: Record<string, unknown> = {}) {
  return {
    id: "p1",
    type: "image",
    name: "photo_1",
    dynamic: true,
    ...overrides,
  };
}

describe("extractTemplateElements", () => {
  it("사진 요소는 id, name, type, source, ratio, fit을 저장한다", () => {
    const elements = [
      photo({ source: "https://x/a.jpg", aspect_ratio: 1, fit: "contain" }),
    ];

    expect(extractTemplateElements(elements, CANVAS)).toEqual([
      {
        id: "p1",
        name: "photo_1",
        type: "image",
        source: "https://x/a.jpg",
        ratio: 1,
        fit: "contain",
      },
    ]);
  });

  it("사진 요소에 aspect_ratio가 있으면 그 값을 ratio로 쓴다", () => {
    const elements = [
      photo({ aspect_ratio: 0.5625, width: "100%", height: "50%" }),
    ];

    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      ratio: 0.5625,
    });
  });

  it("aspect_ratio가 없으면 width·height를 px로 환산해 ratio를 계산한다", () => {
    const elements = [photo({ width: 300, height: "200 px" })];

    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      ratio: 1.5,
    });
  });

  it("vw·vh·vmin·vmax는 출력 캔버스 기준으로 환산한다", () => {
    const elements = [
      photo({ id: "a", name: "a", width: "50 vw", height: "25 vh" }),
      photo({ id: "b", name: "b", width: "10 vmin", height: "10 vmax" }),
    ];

    const [a, b] = extractTemplateElements(elements, CANVAS);
    expect(a).toMatchObject({ ratio: 540 / 480 });
    expect(b).toMatchObject({ ratio: 108 / 192 });
  });

  it("width·height 값이 없으면 기본값 100%를 적용한다", () => {
    const elements = [photo()];

    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      ratio: 1080 / 1920,
    });
  });

  it("%는 부모 composition의 내부 박스(패딩 안쪽) 기준으로 환산한다", () => {
    const elements = [
      {
        id: "c1",
        type: "composition",
        width: 1000,
        height: "1000 px",
        x_padding: "100 px",
        top_padding: 200,
        bottom_padding: 0,
        y_padding: 300,
        elements: [
          {
            id: "c2",
            type: "composition",
            width: "50%",
            elements: [photo({ width: "100%", height: "50%" })],
          },
        ],
      },
    ];

    // c1 내부 박스: 800 × 800 (위 200, 아래 0) → c2: 400 × 800 → 사진: 400 × 400
    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      ratio: 1,
    });
  });

  it("composition 안이라도 vw·vh는 출력 캔버스 기준으로 환산한다", () => {
    const elements = [
      {
        id: "c1",
        type: "composition",
        width: 100,
        height: 100,
        elements: [photo({ width: "100 vw", height: "100 vh" })],
      },
    ];

    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      ratio: 1080 / 1920,
    });
  });

  it.each([
    { width: null, height: 100 },
    { width: "auto", height: 100 },
    { width: 100, height: 0 },
  ])(
    "ratio를 구하지 못한 사진 요소가 있으면 name과 없는 값을 담아 가져오기를 거부한다 (%o)",
    (size) => {
      const elements = [photo(size)];

      expect(() => extractTemplateElements(elements, CANVAS)).toThrow(
        new InvalidTemplateElementError("photo_1: ratio 없음"),
      );
    },
  );

  it("사진 요소의 fit 값이 없으면 cover로 저장한다", () => {
    const elements = [photo()];

    expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
      fit: "cover",
    });
  });

  it.each(["cover", "contain", "fill"])(
    "사진 요소의 fit은 템플릿 값(%s)으로 저장한다",
    (fit) => {
      const elements = [photo({ fit })];

      expect(extractTemplateElements(elements, CANVAS)[0]).toMatchObject({
        fit,
      });
    },
  );

  it("자막 요소는 name의 * 뒤 숫자를 maxLength로 저장한다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_01*23",
        dynamic: true,
        text: "안녕하세요",
      },
    ];

    expect(extractTemplateElements(elements, CANVAS)).toEqual([
      {
        id: "e1",
        name: "자막_01*23",
        type: "text",
        text: "안녕하세요",
        maxLength: 23,
      },
    ]);
  });

  it.each(["자막_01", "자막_01*", "자막_01*abc", "자막_01*0", "자막_01*2.5"])(
    "자막 요소 name에 * 뒤 양의 정수가 없으면 가져오기를 거부한다 (%s)",
    (name) => {
      const elements = [
        { id: "e1", type: "text", name, dynamic: true, text: "" },
      ];

      expect(() => extractTemplateElements(elements, CANVAS)).toThrow(
        InvalidTemplateElementError,
      );
    },
  );

  it("자막 요소의 기본 문구가 최대 글자 수를 넘으면 가져오기를 거부한다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_01*3",
        dynamic: true,
        text: "안녕하세요",
      },
    ];

    expect(() => extractTemplateElements(elements, CANVAS)).toThrow(
      InvalidTemplateElementError,
    );
  });

  it("기본 문구의 글자 수는 공백을 빼고 센다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_01*3",
        dynamic: true,
        text: "안 녕 하",
      },
    ];

    expect(() => extractTemplateElements(elements, CANVAS)).not.toThrow();
  });

  it("기본 문구의 연속된 공백을 하나로 합쳐 저장하고, 앞뒤 공백은 그대로 둔다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_01*10",
        dynamic: true,
        text: " 안녕   하세요\u3164\u200b반가워요 ",
      },
      {
        id: "e2",
        type: "text",
        name: "Title",
        text: " {{신랑}}   ♥  {{신부}} ",
      },
    ];

    expect(extractTemplateElements(elements, CANVAS)).toMatchObject([
      { text: " 안녕 하세요 반가워요 " },
      { text: " {{신랑}} ♥ {{신부}} " },
    ]);
  });
});
