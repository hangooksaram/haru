import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { VideoSlider } from "./VideoSlider";

import type { HeroSlide } from "./video-slides";

const slides: HeroSlide[] = [
  {
    templateId: "template-1",
    title: "첫 번째 영상",
    thumbnailUrl: null,
    category: "프로포즈 영상",
    summary: null,
    href: "/draft/template-1",
    videoSrc: "/a.mp4",
  },
  {
    templateId: "template-2",
    title: "두 번째 영상",
    thumbnailUrl: null,
    category: "식중 영상",
    summary: null,
    href: "/draft/template-2",
    videoSrc: "/b.mp4",
  },
];

function renderSlider() {
  const { container } = render(<VideoSlider slides={slides} />);
  return {
    getVideo: () => container.querySelector("video")!,
    swipeArea: container.querySelector("video")!.parentElement!,
  };
}

describe("VideoSlider (모바일)", () => {
  it("영상이 끝나면 다음 영상으로 자동 전환한다", () => {
    const { getVideo } = renderSlider();

    fireEvent.ended(getVideo());

    expect(getVideo()).toHaveAttribute("src", "/b.mp4");
  });

  it("일시정지 버튼을 누르면 다음 영상으로 넘어가지 않고 지금 영상을 반복한다", () => {
    const { getVideo } = renderSlider();

    fireEvent.click(screen.getByRole("button", { name: "자동 전환 일시정지" }));

    expect(getVideo().loop).toBe(true);
  });

  it("좌우 스와이프로 이동한다", () => {
    const { getVideo, swipeArea } = renderSlider();

    fireEvent.touchStart(swipeArea, { touches: [{ clientX: 200 }] });
    fireEvent.touchEnd(swipeArea, { changedTouches: [{ clientX: 100 }] });
    expect(getVideo()).toHaveAttribute("src", "/b.mp4");

    fireEvent.touchStart(swipeArea, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(swipeArea, { changedTouches: [{ clientX: 200 }] });
    expect(getVideo()).toHaveAttribute("src", "/a.mp4");
  });
});
