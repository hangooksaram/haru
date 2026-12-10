import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PhotoCropDialog } from "./PhotoCropDialog";

import type { Area, MediaSize } from "react-easy-crop";

// 드래그·확대는 외부 라이브러리 동작이라, 원본을 불러왔다는 것과 조정이 끝났다는 것만 흉내 낸다.
vi.mock("react-easy-crop", () => ({
  default: ({
    onCropChange,
    onCropComplete,
    onMediaLoaded,
    onInteractionStart,
  }: {
    onCropChange: (position: { x: number; y: number }) => void;
    onCropComplete: (area: Area, pixels: Area) => void;
    onMediaLoaded: (mediaSize: MediaSize) => void;
    onInteractionStart: () => void;
  }) => (
    <>
      <button
        type="button"
        onClick={() =>
          onMediaLoaded({
            width: 400,
            height: 200,
            naturalWidth: 2000,
            naturalHeight: 1000,
          })
        }
      >
        사진 불러오기
      </button>
      <button
        type="button"
        onClick={() => {
          onInteractionStart();
          onCropChange({ x: 30, y: 40 });
          onCropComplete(
            { x: 10, y: 20, width: 50, height: 60 },
            { x: 0, y: 0, width: 0, height: 0 },
          );
        }}
      >
        영역 옮기기
      </button>
    </>
  ),
}));

// jsdom에는 ResizeObserver가 없어 슬라이더(Radix)가 크기를 재지 못한다.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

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
      slotCaption="신랑신부"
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

  it("원래대로를 누르면 자동 크롭한 영역(가운데·1배)으로 되돌리고, 완료를 눌러야 반영한다", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    await user.click(screen.getByRole("button", { name: "사진 불러오기" }));
    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    await user.click(screen.getByRole("button", { name: "원래대로" }));
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "완료" }));
    // 원본 2:1, 슬롯 1:1 → 가운데에서 가로 절반
    expect(onConfirm).toHaveBeenCalledWith({
      x: 0.25,
      y: 0,
      width: 0.5,
      height: 1,
    });
  });

  it("이미 자동 크롭한 영역(가운데·1배)이면 원래대로를 비활성화한다", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "사진 불러오기" }));
    expect(screen.getByRole("button", { name: "원래대로" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    expect(screen.getByRole("button", { name: "원래대로" })).toBeEnabled();
  });

  it("창을 닫으면 조정한 영역을 반영하지 않는다", async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderDialog();

    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    await user.keyboard("{Escape}");

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });

  it("−/+ 버튼은 배율을 0.1배씩 바꾸고, 1배·3배에서는 비활성화한다", async () => {
    const user = userEvent.setup();
    renderDialog();

    const zoomOut = screen.getByRole("button", { name: "축소" });
    const zoomIn = screen.getByRole("button", { name: "확대" });
    expect(zoomOut).toBeDisabled();

    await user.click(zoomIn);
    expect(screen.getByText("1.1배")).toBeInTheDocument();

    await user.click(zoomOut);
    expect(screen.getByText("1.0배")).toBeInTheDocument();
    expect(zoomOut).toBeDisabled();

    for (let i = 0; i < 20; i += 1) await user.click(zoomIn);
    expect(screen.getByText("3.0배")).toBeInTheDocument();
    expect(zoomIn).toBeDisabled();
  });

  it("안내 칩은 유저가 처음 조작하면 숨긴다", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "사진 불러오기" }));
    expect(
      screen.getByText("끌어서 옮기기 · 스크롤로 확대"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "영역 옮기기" }));
    expect(
      screen.queryByText("끌어서 옮기기 · 스크롤로 확대"),
    ).not.toBeInTheDocument();
  });
});
