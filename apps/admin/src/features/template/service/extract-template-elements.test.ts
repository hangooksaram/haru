import { describe, expect, it } from "vitest";

import {
  extractTemplateElements,
  InvalidTemplateElementError,
} from "./extract-template-elements";

describe("extractTemplateElements", () => {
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

    expect(extractTemplateElements(elements)).toEqual([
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

      expect(() => extractTemplateElements(elements)).toThrow(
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

    expect(() => extractTemplateElements(elements)).toThrow(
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

    expect(() => extractTemplateElements(elements)).not.toThrow();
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

    expect(extractTemplateElements(elements)).toMatchObject([
      { text: " 안녕 하세요 반가워요 " },
      { text: " {{신랑}} ♥ {{신부}} " },
    ]);
  });
});
