import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDraftPreview } from "./useDraftPreview";

import type {
  DraftClip,
  DraftPhoto,
  DraftSavedText,
} from "@/features/draft/types";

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

vi.mock("@/features/template/hooks/useTemplateClipElements", () => ({
  useTemplateClipElements: () => ({
    data: [
      {
        id: "clip_1",
        kind: "clip",
        label: "아기 영상",
        defaultValue: "assets/clip.mp4",
        ratio: 1,
        duration: 3,
      },
    ],
  }),
}));

function createClip(token: string, startTime: number): DraftClip {
  return {
    name: "clip_1",
    url: `https://r2.example/a.mp4?sig=${token}`,
    startTime,
    trimStatus: "trimming",
  };
}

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

function setup(photos: DraftPhoto[] = [], clips: DraftClip[] = []) {
  const { result, rerender } = renderHook(
    (props: {
      photos: DraftPhoto[];
      clips: DraftClip[];
      texts: DraftSavedText[];
    }) =>
      useDraftPreview({
        templateId: "template-1",
        refetchDraft: vi.fn(),
        ...props,
      }),
    {
      initialProps: {
        photos,
        clips,
        texts: [{ name: "caption_1", text: "기존" }],
      },
    },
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

    rerender({
      photos: [],
      clips: [],
      texts: [{ name: "caption_1", text: "안녕" }],
    });

    expect(preview.setValues).toHaveBeenCalledWith({
      caption_1: "안녕",
      couple_1: "assets/couple.jpg",
      clip_1: "assets/clip.mp4",
    });
    expect(preview.showField).toHaveBeenCalledWith("caption_1");
    expect(result.current.activeElementName).toBe("caption_1");
    expect(preview.play).not.toHaveBeenCalled();
  });

  it("클립 구간을 다시 고르면 미리보기에 반영하고 그 위치로 이동한다", () => {
    const texts = [{ name: "caption_1", text: "기존" }];
    const { rerender } = setup([], [createClip("a", 0)]);

    rerender({ photos: [], clips: [createClip("a", 4)], texts });

    expect(preview.setValues).toHaveBeenCalledWith(
      expect.objectContaining({
        clip_1: { url: "https://r2.example/a.mp4?sig=a", startTime: 4 },
      }),
    );
    expect(preview.showField).toHaveBeenCalledWith("clip_1");
  });

  it("시안을 다시 조회해 사진·클립 주소의 서명만 바뀌면 다시 반영하지 않는다", () => {
    const texts = [{ name: "caption_1", text: "기존" }];
    const { rerender } = setup([createPhoto("old")], [createClip("old", 0)]);

    rerender({
      photos: [createPhoto("new")],
      clips: [createClip("new", 0)],
      texts,
    });

    expect(preview.setValues).not.toHaveBeenCalled();
  });
});
