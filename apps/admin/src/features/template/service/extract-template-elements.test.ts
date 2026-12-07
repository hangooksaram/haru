import { describe, expect, it } from "vitest";

import {
  extractTemplateElements,
  InvalidTemplateElementError,
} from "./extract-template-elements";

describe("extractTemplateElements", () => {
  it("텍스트에 placeholder가 있으면 placeholder마다 기본정보로 저장하고, 화면 이름은 -를 공백으로 바꾼다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "Title",
        text: "{{신랑-이름|김민수}} ♥ {{신부}}",
      },
    ];

    expect(extractTemplateElements(elements)).toEqual([
      { type: "기본정보", name: "신랑-이름", label: "신랑 이름" },
      { type: "기본정보", name: "신부", label: "신부" },
    ]);
  });

  it("기본정보 요소는 최대 글자 수를 검사하지 않는다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "Title*3",
        text: "아주 긴 문구 안에 있는 {{신랑}}",
      },
    ];

    expect(() => extractTemplateElements(elements)).not.toThrow();
  });

  it("같은 placeholder가 여러 요소에 있으면 기본정보 하나로 합친다", () => {
    const elements = [
      { id: "e1", type: "text", name: "A", text: "{{신랑}}" },
      { id: "e2", type: "text", name: "B", text: "{{신랑}} {{신부}}" },
    ];

    expect(extractTemplateElements(elements)).toEqual([
      { type: "기본정보", name: "신랑", label: "신랑" },
      { type: "기본정보", name: "신부", label: "신부" },
    ]);
  });

  it("자막_ 이름인데 placeholder가 있으면 가져오기를 거부한다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_01*20",
        dynamic: true,
        text: "저는 {{신랑}} 입니다",
      },
    ];

    expect(() => extractTemplateElements(elements)).toThrow(
      InvalidTemplateElementError,
    );
  });

  it("자막 요소는 이름을 그대로 두고, * 뒤 숫자를 maxLength로, 화면 이름은 *숫자를 빼고 _를 공백으로 바꿔 저장한다", () => {
    const elements = [
      {
        id: "e1",
        type: "text",
        name: "자막_05*22",
        dynamic: true,
        text: "안녕하세요",
      },
    ];

    expect(extractTemplateElements(elements)).toEqual([
      {
        type: "자막",
        name: "자막_05*22",
        label: "자막 05",
        text: "안녕하세요",
        maxLength: 22,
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

  it.each(["자막_*20", "자막_a*20", "자막_1a*20"])(
    "자막 요소 name의 번호가 숫자가 아니면 가져오기를 거부한다 (%s)",
    (name) => {
      const elements = [
        { id: "e1", type: "text", name, dynamic: true, text: "" },
      ];

      expect(() => extractTemplateElements(elements)).toThrow(
        InvalidTemplateElementError,
      );
    },
  );

  it("자막 번호가 겹치면 가져오기를 거부한다", () => {
    const elements = [
      { id: "e1", type: "text", name: "자막_01*10", dynamic: true, text: "" },
      { id: "e2", type: "text", name: "자막_1*20", dynamic: true, text: "" },
    ];

    expect(() => extractTemplateElements(elements)).toThrow(
      InvalidTemplateElementError,
    );
  });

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
        text: " 안녕   하세요ㅤ​반가워요 ",
      },
    ];

    expect(extractTemplateElements(elements)).toMatchObject([
      { text: " 안녕 하세요 반가워요 " },
    ]);
  });

  it("자막은 번호 오름차순으로 정렬하고, 다른 요소는 원래 자리를 유지한다", () => {
    const elements = [
      { id: "e1", type: "text", name: "자막_10*20", dynamic: true, text: "" },
      { id: "e2", type: "text", name: "A", text: "{{신랑}}" },
      { id: "e3", type: "text", name: "자막_2*20", dynamic: true, text: "" },
    ];

    expect(extractTemplateElements(elements)).toMatchObject([
      { name: "자막_2*20" },
      { name: "신랑" },
      { name: "자막_10*20" },
    ]);
  });

  it("placeholder도 없고 자막_ 이름도 아닌 텍스트 요소는 무시됨으로 저장한다", () => {
    const elements = [
      { id: "e1", type: "text", name: "Caption", dynamic: true, text: "안녕" },
    ];

    expect(extractTemplateElements(elements)).toEqual([
      { type: "무시됨", id: "e1", name: "Caption", text: "안녕" },
    ]);
  });

  it("사진 요소는 이름을 그대로 두고, 그룹 이름(첫 _ 앞)은 -를 공백으로 바꿔 저장한다", () => {
    const elements = [
      { id: "e1", type: "image", name: "인트로-사진_01", dynamic: true },
      { id: "e2", type: "image", name: "가족사진", dynamic: true },
    ];

    expect(extractTemplateElements(elements)).toEqual([
      { type: "image", id: "e1", name: "인트로-사진_01", group: "인트로 사진" },
      { type: "image", id: "e2", name: "가족사진", group: "가족사진" },
    ]);
  });

  it("사진은 그룹끼리 모아 그룹이 처음 나온 순서로 두고, 칸이 모두 숫자면 번호 오름차순으로 정렬한다. 다른 요소는 원래 자리를 유지한다", () => {
    const elements = [
      { id: "e1", type: "image", name: "아기돌사진_10", dynamic: true },
      { id: "e2", type: "text", name: "A", text: "{{신랑}}" },
      { id: "e3", type: "image", name: "가족사진", dynamic: true },
      { id: "e4", type: "image", name: "아기돌사진_2", dynamic: true },
    ];

    expect(extractTemplateElements(elements)).toMatchObject([
      { name: "아기돌사진_2" },
      { name: "신랑" },
      { name: "아기돌사진_10" },
      { name: "가족사진" },
    ]);
  });

  it("그룹 안 칸에 숫자가 아닌 것이 섞여 있으면 원래 순서를 유지한다", () => {
    const elements = [
      { id: "e1", type: "image", name: "가족사진_엄마", dynamic: true },
      { id: "e2", type: "image", name: "가족사진_02", dynamic: true },
      { id: "e3", type: "image", name: "가족사진_01", dynamic: true },
    ];

    expect(extractTemplateElements(elements)).toMatchObject([
      { name: "가족사진_엄마" },
      { name: "가족사진_02" },
      { name: "가족사진_01" },
    ]);
  });

  it("사진 요소 이름이 겹치면 가져오기를 거부한다", () => {
    const elements = [
      { id: "e1", type: "image", name: "아기돌사진_01", dynamic: true },
      { id: "e2", type: "image", name: "아기돌사진_01", dynamic: true },
    ];

    expect(() => extractTemplateElements(elements)).toThrow(
      InvalidTemplateElementError,
    );
  });
});
