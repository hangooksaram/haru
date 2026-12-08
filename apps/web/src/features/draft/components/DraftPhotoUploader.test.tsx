import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DraftPhotoUploader } from "./DraftPhotoUploader";

function createPhotoFile(name: string) {
  return new File(["content"], name, { type: "image/jpeg" });
}

describe("DraftPhotoUploader", () => {
  it("파일 선택 입력은 1장만 고를 수 있고, 고른 파일을 onSelect로 전달한다", () => {
    const onSelect = vi.fn();
    render(
      <DraftPhotoUploader
        onSelect={onSelect}
        onDrop={vi.fn()}
        disabled={false}
      />,
    );

    const input = screen.getByRole("button").querySelector("input")!;
    expect(input).not.toHaveAttribute("multiple");

    const files = [createPhotoFile("a.jpg")];
    fireEvent.change(input, { target: { files } });

    expect(onSelect).toHaveBeenCalledWith(files);
  });

  it("드래그앤드랍으로 놓은 파일을 onDrop으로 전달한다", () => {
    const onDrop = vi.fn();
    render(
      <DraftPhotoUploader
        onSelect={vi.fn()}
        onDrop={onDrop}
        disabled={false}
      />,
    );

    const dropZone = screen.getByRole("button");
    const files = [createPhotoFile("a.jpg"), createPhotoFile("b.jpg")];
    fireEvent.drop(dropZone, { dataTransfer: { files } });

    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop.mock.calls[0][0]).toHaveLength(2);
  });

  it("비활성 상태에서는 드랍해도 onDrop이 호출되지 않는다", () => {
    const onDrop = vi.fn();
    render(
      <DraftPhotoUploader onSelect={vi.fn()} onDrop={onDrop} disabled={true} />,
    );

    const dropZone = screen.getByRole("button");
    fireEvent.drop(dropZone, {
      dataTransfer: { files: [createPhotoFile("a.jpg")] },
    });

    expect(onDrop).not.toHaveBeenCalled();
  });
});
