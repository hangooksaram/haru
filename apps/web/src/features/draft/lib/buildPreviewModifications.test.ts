import { describe, expect, it } from "vitest";

import { buildPreviewModifications } from "./buildPreviewModifications";

describe("buildPreviewModifications", () => {
  it("미리보기의 사진 요소에는 원본이 아니라 크롭한 사진을 넣는다", () => {
    const photo = {
      id: "photo-1",
      name: "신랑신부",
      position: 0,
      url: "https://storage.example/original.jpg",
      crop: { x: 0.1, y: 0, width: 0.5, height: 1 },
      croppedUrl: "https://app.example/api/photos/cropped?sig=abc",
    };

    expect(buildPreviewModifications([photo], [])).toEqual({
      신랑신부: "https://app.example/api/photos/cropped?sig=abc",
    });
  });
});
