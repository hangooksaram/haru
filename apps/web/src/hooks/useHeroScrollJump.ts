import { useEffect, type RefObject } from "react";

// smooth 스크롤이 끝날 때까지 추가 휠 입력(트랙패드 관성 포함)을 무시하는 시간
const JUMP_LOCK_MS = 800;

// 히어로 바로 아래(목록 시작) 스크롤 위치.
// sticky 헤더가 목록 윗부분을 가리지 않도록 헤더 높이만큼 덜 내려간다.
export function getBelowHeroScrollTop(hero: HTMLElement): number {
  const headerHeight =
    document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
  return hero.offsetTop + hero.offsetHeight - headerHeight;
}

// 히어로 영역에서 휠을 내리면 히어로 바로 아래로, 그 지점에서 올리면 히어로 맨 위로 한 번에 이동한다.
// 히어로 아래 영역에서는 개입하지 않는다.
export function useHeroScrollJump(heroRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let locked = false;
    let unlockTimer: ReturnType<typeof setTimeout> | undefined;

    const handleWheel = (event: WheelEvent) => {
      const hero = heroRef.current;
      // 모바일에서는 히어로가 숨겨져 높이가 0이다.
      if (!hero || hero.offsetHeight === 0) {
        return;
      }

      const target = getBelowHeroScrollTop(hero);
      const y = window.scrollY;

      if (locked) {
        if (y <= target + 1) {
          event.preventDefault();
        }
        return;
      }

      let top: number | null = null;
      if (event.deltaY > 0 && y < target - 1) {
        top = target;
      } else if (event.deltaY < 0 && y > 1 && y <= target + 1) {
        top = 0;
      }
      if (top === null) {
        return;
      }

      event.preventDefault();
      locked = true;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      unlockTimer = setTimeout(() => {
        locked = false;
      }, JUMP_LOCK_MS);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      clearTimeout(unlockTimer);
    };
  }, [heroRef]);
}
