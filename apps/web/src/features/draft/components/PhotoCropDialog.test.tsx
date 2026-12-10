import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PhotoCropDialog } from "./PhotoCropDialog";

import type { Area } from "react-easy-crop";

// 드래그·확대는 외부 라이브러리 동작이라, 조정이 끝났다고 알리는 것만 흉내 낸다.
vi.mock("react-easy-crop", () => ({
  default: ({
    onCropComplete,
  }: {
    onCropComplete: (area: Area, pixels: Area) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onCropComplete(
          { x: 10, y: 20, width: 50, height: 60 },
          { x: 0, y: 0, width: 0, height: 0 },
        )
      }
    >
      영역 옮기기
    </button>
  ),
}));

const PHOTO = {
  id: "photo-1",
  name: "신랑신부",
  position: 0,
  url: "/original.jpg",
  crop: { x: 0, y: 0, width: 1, height: 1 },
  croppedUrl: "/cropped.jpg",
};

function renderDialog() {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  render(
    <PhotoCropDialog
      photo={PHOTO}
      ratio={1}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );

  return { onConfirm, onCancel };
}

describe("PhotoCropDialog", () => {
  it("크롭 영역을 옮기는 동안에는 반영하지 않고, 완료를 누르면 조정한 영역을 반영한다", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "완료" }));
    expect(onConfirm).toHaveBeenCalledWith({
      x: 0.1,
      y: 0.2,
      width: 0.5,
      height: 0.6,
    });
  });

  it("취소하면 조정한 영역을 반영하지 않는다", async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderDialog();

    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });
});
