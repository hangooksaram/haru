import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DraftPreviewBinding,
  DraftPreviewProvider,
  useDraftPreviewContext,
} from "./DraftPreviewProvider";

const { createTemplatePreview, dispose } = vi.hoisted(() => {
  const dispose = vi.fn();
  return {
    dispose,
    createTemplatePreview: vi.fn(() => ({
      setValues: vi.fn(),
      showField: vi.fn(),
      play: vi.fn(),
      dispose,
    })),
  };
});
const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));

vi.mock("@haru/video-engine/browser", () => ({ createTemplatePreview }));
vi.mock("@/features/template/hooks/useTemplate", () => ({
  useTemplate: () => ({
    data: { previewUrl: "/template-files/index.html", aspectRatio: "16:9" },
  }),
}));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements: () => ({ data: [] }),
}));
vi.mock("@/features/template/hooks/useTemplatePhotoElements", () => ({
  useTemplatePhotoElements: () => ({ data: [] }),
}));
vi.mock("@/features/template/hooks/useTemplateClipElements", () => ({
  useTemplateClipElements: () => ({ data: [] }),
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({ useDraftId }));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));

function PlayerContainer() {
  const { containerRef } = useDraftPreviewContext();
  return <div ref={containerRef} />;
}

function SegmentCount() {
  const { segments } = useDraftPreviewContext();
  return <p data-testid="segment-count">{segments.length}</p>;
}

function Harness({ step }: { step: "photos" | "text" }) {
  return (
    <DraftPreviewProvider templateId="template-1">
      <PlayerContainer />
      <SegmentCount />
      {step === "photos" ? (
        <DraftPreviewBinding
          segments={[{ name: "1", label: "사진", filled: true }]}
        />
      ) : (
        <DraftPreviewBinding
          segments={[
            { name: "a", label: "자막 1", filled: true },
            { name: "b", label: "자막 2", filled: false },
          ]}
        />
      )}
    </DraftPreviewProvider>
  );
}

describe("DraftPreviewProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDraftId.mockReturnValue({ draftId: "draft-1" });
    useDraft.mockReturnValue({ data: { photos: [], clips: [], texts: [] } });
  });

  it("스텝을 이동해도 미리보기를 새로 만들거나 해제하지 않는다", () => {
    const { rerender } = render(<Harness step="photos" />);

    expect(createTemplatePreview).toHaveBeenCalledTimes(1);

    rerender(<Harness step="text" />);
    rerender(<Harness step="photos" />);

    expect(createTemplatePreview).toHaveBeenCalledTimes(1);
    expect(dispose).not.toHaveBeenCalled();
  });

  it("스텝이 바뀌면 해당 스텝의 요소 목록으로 갱신한다", () => {
    const { rerender } = render(<Harness step="photos" />);

    expect(screen.getByTestId("segment-count")).toHaveTextContent("1");

    act(() => {
      rerender(<Harness step="text" />);
    });

    expect(screen.getByTestId("segment-count")).toHaveTextContent("2");
  });
});
