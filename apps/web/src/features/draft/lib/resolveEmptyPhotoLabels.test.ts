import { describe, expect, it } from "vitest";

import { resolveEmptyPhotoLabels } from "./resolveEmptyPhotoLabels";

describe("resolveEmptyPhotoLabels", () => {
  it("채워지지 않은 라벨을 템플릿 순서대로 반환한다", () => {
    const labels = ["신랑신부", "가족사진", "커플사진"];

    expect(resolveEmptyPhotoLabels(labels, ["가족사진"])).toEqual([
      "신랑신부",
      "커플사진",
    ]);
  });

  it("모두 채워져 있으면 빈 배열을 반환한다", () => {
    const labels = ["신랑신부", "가족사진"];

    expect(resolveEmptyPhotoLabels(labels, ["신랑신부", "가족사진"])).toEqual(
      [],
    );
  });

  it("아무것도 채워지지 않았으면 전체 라벨을 반환한다", () => {
    const labels = ["신랑신부", "가족사진"];

    expect(resolveEmptyPhotoLabels(labels, [])).toEqual([
      "신랑신부",
      "가족사진",
    ]);
  });

  it("targetLabel을 지정하면 그 라벨을 맨 앞으로 보낸다", () => {
    const labels = ["신랑신부", "가족사진", "신부 얼굴"];

    expect(resolveEmptyPhotoLabels(labels, ["가족사진"], "신부 얼굴")).toEqual([
      "신부 얼굴",
      "신랑신부",
    ]);
  });

  it("템플릿 순서가 섞여 있어도 화면에 보이는 라벨 순서대로 반환한다", () => {
    const labels = [
      "인트로-사진_1",
      "인트로-사진_2",
      "인트로-신문-사진",
      "인트로-사진_3",
      "신랑-어린시절-사진_2",
      "커플-사진_1",
      "신랑-어린시절-사진_1",
    ];

    expect(resolveEmptyPhotoLabels(labels, ["인트로-사진_1"])).toEqual([
      "인트로-사진_2",
      "인트로-사진_3",
      "인트로-신문-사진",
      "신랑-어린시절-사진_1",
      "신랑-어린시절-사진_2",
      "커플-사진_1",
    ]);
  });

  it("targetLabel을 지정하면 그 라벨 다음으로 같은 라벨의 빈 슬롯을 채운다", () => {
    const labels = [
      "인트로-사진_1",
      "인트로-사진_2",
      "인트로-신문-사진",
      "인트로-사진_3",
      "커플-사진_1",
    ];

    expect(
      resolveEmptyPhotoLabels(labels, ["인트로-사진_1"], "인트로-사진_2"),
    ).toEqual([
      "인트로-사진_2",
      "인트로-사진_3",
      "인트로-신문-사진",
      "커플-사진_1",
    ]);
  });

  it("targetLabel이 이미 채워져 있으면 무시한다", () => {
    const labels = ["신랑신부", "가족사진"];

    expect(resolveEmptyPhotoLabels(labels, ["가족사진"], "가족사진")).toEqual([
      "신랑신부",
    ]);
  });
});
