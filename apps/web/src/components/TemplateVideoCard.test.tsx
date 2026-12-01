import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TemplateVideoCard } from "./TemplateVideoCard";

import type { Template } from "@/features/template/types";

const template: Template = {
  id: "template-1",
  name: "프로포즈",
  price: 10000,
  tags: [],
  duration: 30,
  photoCount: 5,
  summary: null,
  thumbnailUrl:
    "https://images.example.com/templates/template-1/thumbnail.jpg?v=1",
};

function renderCard() {
  const { container } = render(
    <TemplateVideoCard template={template} videoSrc="/preview.mp4" />,
  );
  return {
    video: container.querySelector("video")!,
    thumbnail: container.querySelector("img")!,
  };
}

describe("TemplateVideoCard", () => {
  it("미리보기 영상이 재생되는 동안 썸네일을 가린다", () => {
    const { video, thumbnail } = renderCard();

    expect(thumbnail).toHaveClass("opacity-100");
    fireEvent.playing(video);
    expect(thumbnail).toHaveClass("opacity-0");
  });

  it("미리보기 영상 재생이 끝나면 다시 썸네일을 보여준다", () => {
    const { video, thumbnail } = renderCard();

    fireEvent.playing(video);
    fireEvent.pause(video);
    expect(thumbnail).toHaveClass("opacity-100");
  });
});
