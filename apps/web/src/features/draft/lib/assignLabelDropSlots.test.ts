import { describe, expect, it } from "vitest";

import { assignLabelDropSlots } from "./assignLabelDropSlots";

function createFiles(count: number) {
  return Array.from(
    { length: count },
    (_, index) => new File(["x"], `${index}.jpg`, { type: "image/jpeg" }),
  );
}

const SLOTS = [
  { name: "인트로-사진_1", photo: { id: "p1" } },
  { name: "인트로-사진_2", photo: null },
  { name: "인트로-사진_3", photo: null },
];

function summarize(result: ReturnType<typeof assignLabelDropSlots>) {
  return result.assignments.map(({ slotName, replacePhotoId }) => [
    slotName,
    replacePhotoId,
  ]);
}

describe("assignLabelDropSlots", () => {
  it("빈 슬롯부터 번호 순으로 채운다", () => {
    const result = assignLabelDropSlots(SLOTS, createFiles(2));

    expect(summarize(result)).toEqual([
      ["인트로-사진_2", null],
      ["인트로-사진_3", null],
    ]);
  });

  it("빈 슬롯을 다 채우고 남은 사진은 기존 사진을 번호 순으로 교체한다", () => {
    const result = assignLabelDropSlots(SLOTS, createFiles(3));

    expect(summarize(result)).toEqual([
      ["인트로-사진_2", null],
      ["인트로-사진_3", null],
      ["인트로-사진_1", "p1"],
    ]);
  });

  it("라벨의 슬롯보다 많은 사진은 올리지 않는다", () => {
    const result = assignLabelDropSlots(SLOTS, createFiles(4));

    expect(result.assignments).toHaveLength(3);
    expect(result.rejectedCount).toBe(1);
  });

  it("라벨이 다 차 있으면 1번부터 번호 순으로 교체한다", () => {
    const result = assignLabelDropSlots(
      [
        { name: "커플-사진_1", photo: { id: "p1" } },
        { name: "커플-사진_2", photo: { id: "p2" } },
      ],
      createFiles(1),
    );

    expect(summarize(result)).toEqual([["커플-사진_1", "p1"]]);
  });
});
