import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDraftTexts } from "./useDraftTexts";

const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useTemplateTextElements } = vi.hoisted(() => ({
  useTemplateTextElements: vi.fn(),
}));
const { useUpdateDraftTexts } = vi.hoisted(() => ({
  useUpdateDraftTexts: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/features/draft/lib/showAutosaveIntroOnce", () => ({
  showAutosaveIntroOnce: vi.fn(),
}));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({ useDraftId }));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));
vi.mock("@/features/template/hooks/useTemplateTextElements", () => ({
  useTemplateTextElements,
}));
vi.mock("@/features/draft/hooks/useUpdateDraftTexts", () => ({
  useUpdateDraftTexts,
}));

const AUTOSAVE_DEBOUNCE_MS = 500;

function setup(mutateAsync: ReturnType<typeof vi.fn>) {
  useDraftId.mockReturnValue({ draftId: "draft-1" });
  useDraft.mockReturnValue({ data: { texts: [] }, isLoading: false });
  useTemplateTextElements.mockReturnValue({
    data: [
      { id: "info_shop", kind: "info", label: "상호명", defaultValue: "" },
    ],
    isLoading: false,
  });
  useUpdateDraftTexts.mockReturnValue({ mutateAsync });

  return renderHook(() => useDraftTexts("template-1"));
}

// 브라우저 기본 경고는 beforeunload 이벤트를 막았는지로 확인한다.
function isLeaveWarned(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

async function typeAndWaitForSave(
  result: ReturnType<typeof setup>["result"],
  text: string,
) {
  act(() => result.current.changeValue("info_shop", text));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
  });
}

describe("useDraftTexts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("저장 중에 브라우저를 닫거나 새로고침하면 경고를 띄운다", () => {
    const { result } = setup(vi.fn(() => new Promise(() => {})));

    act(() => result.current.changeValue("info_shop", "하루"));

    expect(result.current.saveStatus).toBe("saving");
    expect(isLeaveWarned()).toBe(true);
  });

  it("대기·저장됨·저장 실패 상태에서는 경고를 띄우지 않는다", async () => {
    const mutateAsync = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("실패"));
    const { result } = setup(mutateAsync);

    expect(result.current.saveStatus).toBe("idle");
    expect(isLeaveWarned()).toBe(false);

    await typeAndWaitForSave(result, "하루");
    expect(result.current.saveStatus).toBe("saved");
    expect(isLeaveWarned()).toBe(false);

    await typeAndWaitForSave(result, "하루하루");
    expect(result.current.saveStatus).toBe("error");
    expect(isLeaveWarned()).toBe(false);
  });

  it("저장에 실패한 뒤 다시 시도하면 마지막 입력을 다시 저장한다", async () => {
    const mutateAsync = vi
      .fn()
      .mockRejectedValueOnce(new Error("실패"))
      .mockResolvedValueOnce(undefined);
    const { result } = setup(mutateAsync);

    await typeAndWaitForSave(result, "하루");
    expect(result.current.saveStatus).toBe("error");

    await act(async () => {
      result.current.retrySave();
    });

    expect(mutateAsync).toHaveBeenCalledTimes(2);
    expect(mutateAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({
        texts: [{ name: "info_shop", text: "하루" }],
      }),
    );
    expect(result.current.saveStatus).toBe("saved");
  });
});
