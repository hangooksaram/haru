import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DraftPhotoGrid, type DraftPhotoGroup } from "./DraftPhotoGrid";

function createFile(name: string) {
  return new File(["x"], name, { type: "image/jpeg" });
}

const GROUPS: DraftPhotoGroup[] = [
  {
    id: "baby",
    label: "아기돌사진",
    slots: [
      {
        name: "baby_1",
        photo: {
          id: "p1",
          name: "baby_1",
          position: 0,
          url: "/a.jpg",
          crop: { x: 0, y: 0, width: 1, height: 1 },
          croppedUrl: "/a-cropped.jpg",
        },
        status: "empty",
      },
      { name: "baby_2", photo: null, status: "empty" },
    ],
  },
];

function renderGrid() {
  const onSlotDrop = vi.fn();
  const onLabelDrop = vi.fn();

  render(
    <DraftPhotoGrid
      groups={GROUPS}
      activeElementName="baby_1"
      onSwap={vi.fn()}
      onUpload={vi.fn()}
      onReplace={vi.fn()}
      onSlotDrop={onSlotDrop}
      onLabelDrop={onLabelDrop}
      onSelect={vi.fn()}
      onAdjustCrop={vi.fn()}
      replacingPhotoIds={new Set()}
      uploadDisabled={false}
      isDraggingFile={false}
    />,
  );

  return { onSlotDrop, onLabelDrop };
}

describe("DraftPhotoGrid", () => {
  it("라벨 영역에 놓으면 그 라벨에 놓은 파일을 모두 전달한다", () => {
    const { onSlotDrop, onLabelDrop } = renderGrid();

    const files = [createFile("a.jpg"), createFile("b.jpg")];
    fireEvent.drop(
      screen.getByRole("group", { name: "아기돌사진 라벨 영역" }),
      {
        dataTransfer: { files },
      },
    );

    expect(onLabelDrop).toHaveBeenCalledWith("baby", files);
    expect(onSlotDrop).not.toHaveBeenCalled();
  });

  it("사진이 있는 슬롯에 놓으면 그 슬롯에 놓은 것으로 처리한다", () => {
    const { onSlotDrop, onLabelDrop } = renderGrid();

    const files = [createFile("a.jpg")];
    fireEvent.drop(screen.getByAltText("1"), { dataTransfer: { files } });

    expect(onSlotDrop).toHaveBeenCalledWith("baby_1", files);
    expect(onLabelDrop).not.toHaveBeenCalled();
  });

  it("빈 슬롯에 놓으면 그 슬롯에 놓은 것으로 처리한다", () => {
    const { onSlotDrop, onLabelDrop } = renderGrid();

    const files = [createFile("a.jpg")];
    fireEvent.drop(screen.getByRole("button", { name: "사진 선택" }), {
      dataTransfer: { files },
    });

    expect(onSlotDrop).toHaveBeenCalledWith("baby_2", files);
    expect(onLabelDrop).not.toHaveBeenCalled();
  });
});
