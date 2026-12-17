import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DesktopHeroVideo } from "./DesktopHeroVideo";

import type { HeroSlide } from "./video-slides";

const slides: HeroSlide[] = [
  {
    templateId: "template-1",
    title: "첫 번째 영상",
    thumbnailUrl: null,
    category: "프로포즈 영상",
    summary: "첫 번째 소개",
    href: "/draft/template-1",
    videoSrc: "/a.mp4",
  },
  {
    templateId: "template-2",
    title: "두 번째 영상",
    thumbnailUrl: null,
    category: "식중 영상",
    summary: "두 번째 소개",
    href: "/draft/template-2",
    videoSrc: "/b.mp4",
  },
];

function renderHero() {
  const { container } = render(<DesktopHeroVideo slides={slides} />);
  return {
    hero: container.querySelector(".home-hero-video")!,
    getVideo: () => container.querySelector("video")!,
  };
}

describe("DesktopHeroVideo", () => {
  it("영상이 끝나면 다음 영상으로 자동 전환한다", () => {
    const { getVideo } = renderHero();

    fireEvent.ended(getVideo());

    expect(getVideo()).toHaveAttribute("src", "/b.mp4");
  });

  it("일시정지 버튼을 누르면 다음 영상으로 넘어가지 않고 지금 영상을 반복한다", () => {
    const { getVideo } = renderHero();

    expect(getVideo().loop).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "자동 전환 일시정지" }));
    expect(getVideo().loop).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "자동 전환 재생" }));
    expect(getVideo().loop).toBe(false);
  });

  it("마우스를 올리면 다음 영상으로 넘어가지 않고 지금 영상을 반복한다", () => {
    const { hero, getVideo } = renderHero();

    fireEvent.mouseEnter(hero);
    expect(getVideo().loop).toBe(true);

    fireEvent.mouseLeave(hero);
    expect(getVideo().loop).toBe(false);
  });

  it("이전/다음 화살표와 썸네일 목록으로 이동한다", () => {
    const { getVideo } = renderHero();

    fireEvent.click(screen.getByRole("button", { name: "다음 영상" }));
    expect(getVideo()).toHaveAttribute("src", "/b.mp4");

    fireEvent.click(screen.getByRole("button", { name: "이전 영상" }));
    expect(getVideo()).toHaveAttribute("src", "/a.mp4");

    fireEvent.click(screen.getByRole("button", { name: "두 번째 영상 보기" }));
    expect(getVideo()).toHaveAttribute("src", "/b.mp4");
  });

  it("슬라이드가 바뀌면 카테고리·소개 문구·제작하기 링크도 그 영상의 내용으로 바뀐다", () => {
    renderHero();

    expect(screen.getByText("프로포즈 영상")).toBeInTheDocument();
    expect(screen.getByText("첫 번째 소개")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다음 영상" }));

    expect(screen.getByText("식중 영상")).toBeInTheDocument();
    expect(screen.getByText("두 번째 소개")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "이 영상으로 제작하기" }),
    ).toHaveAttribute("href", "/draft/template-2");
  });
});
