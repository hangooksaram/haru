import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDraftPreview } from "./useDraftPreview";

import type { DraftPhoto, DraftSavedText } from "@/features/draft/types";

const { createTemplatePreview, preview } = vi.hoisted(() => {
  const preview = {
    setValues: vi.fn(),
    showField: vi.fn(),
    play: vi.fn(),
    dispose: vi.fn(),
  };
  return { preview, createTemplatePreview: vi.fn(() => preview) };
});

vi.mock("@haru/video-engine/browser", () => ({ createTemplatePreview }));
vi.mock("@/features/template/hooks/useTemplate", () => ({
  useTemplate: () => ({
    data: { previewUrl: "/template-files/index.html", aspectRatio: "16:9" },
  }),
}));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements: () => ({
    data: [
      {
        id: "caption_1",
        kind: "caption",
        label: "첫 자막",
        defaultValue: "기본 문구",
        maxLength: 10,
      },
    ],
  }),
}));
vi.mock("@/features/template/hooks/useTemplatePhotoElements", () => ({
  useTemplatePhotoElements: () => ({
    data: [
      {
        id: "couple_1",
        kind: "photo",
        group: "couple",
        label: "커플 사진",
        defaultValue: "assets/couple.jpg",
        ratio: 1,
      },
    ],
  }),
}));

function createPhoto(token: string): DraftPhoto {
  return {
    id: "photo-1",
    name: "couple_1",
    position: 0,
    url: `https://storage.example/a.jpg?token=${token}`,
    crop: { x: 0, y: 0, width: 1, height: 1 },
    croppedUrl: `https://app.example/cropped?sig=${token}`,
  };
}

function setup(photos: DraftPhoto[] = []) {
  const { result, rerender } = renderHook(
    (props: { photos: DraftPhoto[]; texts: DraftSavedText[] }) =>
      useDraftPreview({
        templateId: "template-1",
        refetchDraft: vi.fn(),
        ...props,
      }),
    { initialProps: { photos, texts: [{ name: "caption_1", text: "기존" }] } },
  );
  act(() => result.current.containerRef(document.createElement("div")));

  return { result, rerender };
}

describe("useDraftPreview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("요소를 선택하면 해당 요소의 위치로 이동하고, 재생하지 않는다", () => {
    const { result } = setup();

    act(() => result.current.selectElement("caption_1"));

    expect(preview.showField).toHaveBeenCalledWith("caption_1");
    expect(preview.play).not.toHaveBeenCalled();
  });

  it("사진·텍스트가 반영되면 해당 요소의 위치로 이동해 멈추고, 자동 재생하지 않는다", () => {
    const { result, rerender } = setup();

    rerender({ photos: [], texts: [{ name: "caption_1", text: "안녕" }] });

    expect(preview.setValues).toHaveBeenCalledWith({
      caption_1: "안녕",
      couple_1: "assets/couple.jpg",
    });
    expect(preview.showField).toHaveBeenCalledWith("caption_1");
    expect(result.current.activeElementName).toBe("caption_1");
    expect(preview.play).not.toHaveBeenCalled();
  });

  it("시안을 다시 조회해 사진 주소의 서명만 바뀌면 다시 반영하지 않는다", () => {
    const texts = [{ name: "caption_1", text: "기존" }];
    const { rerender } = setup([createPhoto("old")]);

    rerender({ photos: [createPhoto("new")], texts });

    expect(preview.setValues).not.toHaveBeenCalled();
  });
});
