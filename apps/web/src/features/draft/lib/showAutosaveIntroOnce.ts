import { toast } from "sonner";

const AUTOSAVE_INTRO_SEEN_KEY = "haru:autosave-intro-seen";

// 정책: 처음 입력하면 자동 저장 안내 토스트를 브라우저당 한 번만 띄운다.
// 본 적을 기록할 수 없는 환경(저장소 차단 등)에서는 매번 뜨지 않도록 띄우지 않는다.
export function showAutosaveIntroOnce() {
  try {
    if (localStorage.getItem(AUTOSAVE_INTRO_SEEN_KEY)) return;
    localStorage.setItem(AUTOSAVE_INTRO_SEEN_KEY, "1");
  } catch {
    return;
  }

  toast("입력 내용은 자동 저장돼요");
}
