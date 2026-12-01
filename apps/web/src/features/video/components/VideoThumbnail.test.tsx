import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getPlaceholderBgClass } from "@/features/template/lib/getPlaceholderBgClass";

import { VideoThumbnail } from "./VideoThumbnail";

describe("VideoThumbnail", () => {
  it("영상 카드에 템플릿 썸네일을 보여준다", () => {
    const { container } = render(
      <VideoThumbnail
        templateId="template-1"
        thumbnailUrl="https://images.example.com/templates/template-1/thumbnail.jpg?v=1"
      />,
    );

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://images.example.com/templates/template-1/thumbnail.jpg?v=1",
    );
  });

  it("썸네일 URL이 null이면 이미지 대신 대체 배경을 보여준다", () => {
    const { container } = render(
      <VideoThumbnail templateId="template-1" thumbnailUrl={null}>
        <span>제작 중</span>
      </VideoThumbnail>,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container.firstChild).toHaveClass(
      getPlaceholderBgClass("template-1"),
    );
    expect(screen.getByText("제작 중")).toBeInTheDocument();
  });
});
