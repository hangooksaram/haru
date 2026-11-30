import { describe, expect, it } from "vitest";

import { decideVideoWebhookAction } from "./decideVideoWebhookAction";

describe("decideVideoWebhookAction", () => {
  it("제작 상태는 제작 중 / 완료 / 실패로 구분한다", () => {
    expect(decideVideoWebhookAction("rendering", "succeeded")).toBe("succeed");
    expect(decideVideoWebhookAction("rendering", "failed")).toBe("fail");

    // 완료·실패가 아닌 Creatomate 상태는 저장하지 않는다.
    for (const status of ["planned", "waiting", "transcribing", "rendering"]) {
      expect(decideVideoWebhookAction("rendering", status)).toBe("ignore");
    }

    // 이미 완료·실패한 제작에 다시 온 알림은 반영하지 않는다.
    expect(decideVideoWebhookAction("succeeded", "failed")).toBe("ignore");
    expect(decideVideoWebhookAction("failed", "succeeded")).toBe("ignore");
  });
});
