import { DndContext } from "@dnd-kit/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DraftPhotoLabelCard } from "./DraftPhotoLabelCard";

describe("DraftPhotoLabelCard", () => {
  it("라벨명과 채운 슬롯 수를 보여준다", () => {
    render(
      <DndContext>
        <DraftPhotoLabelCard
          label="아기돌사진"
          slots={[
            {
              name: "아기돌사진_01",
              caption: "01",
              photo: {
                id: "p1",
                name: "아기돌사진_01",
                position: 0,
                url: "/a.jpg",
                crop: { x: 0, y: 0, width: 1, height: 1 },
                croppedUrl: "/a-cropped.jpg",
              },
              status: "empty",
            },
            {
              name: "아기돌사진_02",
              caption: "02",
              photo: null,
              status: "empty",
            },
            {
              name: "아기돌사진_03",
              caption: "03",
              photo: null,
              status: "empty",
            },
          ]}
          activeElementName="아기돌사진_01"
          onUpload={vi.fn()}
          onReplace={vi.fn()}
          onSelect={vi.fn()}
          onAdjustCrop={vi.fn()}
          onSlotDrop={vi.fn()}
          onPickLabelFiles={vi.fn()}
          replacingPhotoIds={new Set()}
          uploadDisabled={false}
          registerNode={vi.fn()}
          isDraggingFile={false}
          fileDrop={null}
        />
      </DndContext>,
    );

    expect(screen.getByText("아기돌사진")).toBeInTheDocument();
    expect(screen.getByText("1 / 3장")).toBeInTheDocument();
    expect(screen.getByAltText("01")).toBeInTheDocument();
  });

  it("선택 슬롯이 없는 라벨 카드는 한 줄로 접고, 누르면 그 카드의 첫 슬롯을 선택한다", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    renderCard({ activeElementName: "다른라벨_01", onSelect });

    await user.click(screen.getByRole("button", { name: /아기돌사진/ }));

    expect(onSelect).toHaveBeenCalledWith("아기돌사진_01");
  });

  it("선택 슬롯이 있는 카드는 접지 않는다", () => {
    renderCard({ activeElementName: "아기돌사진_02" });

    expect(
      screen.queryByRole("button", { name: /아기돌사진/ }),
    ).not.toBeInTheDocument();
  });

  it("선택 표시에 아이콘·뱃지·문구를 쓰지 않는다", () => {
    renderCard({ activeElementName: "아기돌사진_02" });

    expect(screen.queryByText(/미리보기 중|현재 장면/)).not.toBeInTheDocument();
  });
});

function renderCard({
  activeElementName,
  onSelect = vi.fn(),
}: {
  activeElementName: string;
  onSelect?: (name: string) => void;
}) {
  render(
    <DndContext>
      <DraftPhotoLabelCard
        label="아기돌사진"
        slots={[
          {
            name: "아기돌사진_01",
            caption: "01",
            photo: null,
            status: "empty",
          },
          {
            name: "아기돌사진_02",
            caption: "02",
            photo: null,
            status: "empty",
          },
        ]}
        activeElementName={activeElementName}
        onUpload={vi.fn()}
        onReplace={vi.fn()}
        onSelect={onSelect}
        onAdjustCrop={vi.fn()}
        onSlotDrop={vi.fn()}
        onPickLabelFiles={vi.fn()}
        replacingPhotoIds={new Set()}
        uploadDisabled={false}
        registerNode={vi.fn()}
        isDraggingFile={false}
        fileDrop={null}
      />
    </DndContext>,
  );
}
