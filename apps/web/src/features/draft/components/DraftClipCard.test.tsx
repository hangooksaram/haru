import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { draftQueryKey } from "@/features/draft/lib/draftQueryKey";

import { DraftClipCard } from "./DraftClipCard";

import type { Draft, DraftClip } from "@/features/draft/types";
import type { TemplateClipElement } from "@/features/template/types";

const { toast, readClipDuration, uploadClipFile, requestApiJson } = vi.hoisted(
  () => ({
    toast: { error: vi.fn() },
    readClipDuration: vi.fn(),
    uploadClipFile: vi.fn(),
    requestApiJson: vi.fn(),
  }),
);

vi.mock("sonner", () => ({ toast }));
vi.mock("@/features/draft/lib/showAutosaveIntroOnce", () => ({
  showAutosaveIntroOnce: vi.fn(),
}));
vi.mock("@/features/draft/lib/readClipDuration", () => ({ readClipDuration }));
vi.mock("@/features/draft/lib/uploadClipFile", () => ({ uploadClipFile }));
vi.mock("@/features/draft/lib/drawClipFrames", () => ({
  drawClipFrames: vi.fn(),
}));
vi.mock("@/lib/requestApi", () => ({ requestApiJson }));

const ELEMENT: TemplateClipElement = {
  id: "clip_1",
  kind: "clip",
  label: "아기 영상",
  defaultValue: "",
  ratio: 1,
  duration: 3,
};
const SAVED_CLIP: DraftClip = {
  name: "clip_1",
  url: "https://r2.example/draft-1/original/old.mp4?sig=a",
  startTime: 4,
  trimStatus: "ready",
};
const FILE = new File(["x"], "baby.mp4", { type: "video/mp4" });

function renderCard(clip: DraftClip | null = null) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(draftQueryKey("draft-1"), {
    id: "draft-1",
    clips: clip ? [clip] : [],
  } as unknown as Draft);

  render(
    <QueryClientProvider client={queryClient}>
      <DraftClipCard
        draftId="draft-1"
        element={ELEMENT}
        clip={clip}
        isSelected
        onSelect={() => {}}
        highlightToken={null}
      />
    </QueryClientProvider>,
  );

  return {
    getSavedClips: () =>
      queryClient.getQueryData<Draft>(draftQueryKey("draft-1"))?.clips,
  };
}

function selectFile(file = FILE) {
  fireEvent.change(screen.getByLabelText("아기 영상 영상 파일"), {
    target: { files: [file] },
  });
}

// 구간 선택 창에서 10초짜리 영상을 불러온 상태로 만든다.
async function loadSegmentVideo() {
  const video = await screen.findByLabelText("선택한 구간");
  Object.defineProperty(video, "duration", { value: 10 });
  fireEvent.loadedMetadata(video);
}

function getRequests(method: string) {
  return requestApiJson.mock.calls
    .filter(([, options]) => options.method === method)
    .map(([url, { body }]) => ({ url, body }));
}

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:clip");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  readClipDuration.mockResolvedValue(10);
  uploadClipFile.mockResolvedValue(undefined);
  requestApiJson.mockImplementation(async (_url, { method, body }) =>
    method === "POST"
      ? { path: "draft-1/original/new.mp4", uploadUrl: "https://r2.example" }
      : { ...SAVED_CLIP, startTime: body.startTime, trimStatus: "trimming" },
  );
});

describe("클립 올리기", () => {
  it("200MB를 넘는 파일은 올리지 않고 이유를 안내한다", async () => {
    renderCard();
    const file = new File(["x"], "big.mp4", { type: "video/mp4" });
    Object.defineProperty(file, "size", { value: 200 * 1024 * 1024 + 1 });

    selectFile(file);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "파일 용량이 200MB를 초과합니다.",
      ),
    );
    expect(requestApiJson).not.toHaveBeenCalled();
  });

  it("자리보다 짧은 영상은 올리지 않고 필요한 길이를 안내한다", async () => {
    readClipDuration.mockResolvedValue(2);
    renderCard();

    selectFile();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "영상 길이가 부족해요. 3초 이상의 영상을 올려 주세요.",
      ),
    );
    expect(requestApiJson).not.toHaveBeenCalled();
  });

  it("50초를 넘는 영상은 올리지 않고 이유를 안내한다", async () => {
    readClipDuration.mockResolvedValue(51);
    renderCard();

    selectFile();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "영상이 너무 길어요. 50초 이하의 영상을 올려 주세요.",
      ),
    );
    expect(requestApiJson).not.toHaveBeenCalled();
  });

  it("자리와 길이가 같은 영상이면 구간 선택 창을 열지 않고 저장한다", async () => {
    readClipDuration.mockResolvedValue(3);
    renderCard();

    selectFile();

    await waitFor(() => expect(getRequests("PUT")).toHaveLength(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("올리는 동안 업로드 중으로 표시하고, 실패하면 다시 시도할 수 있다", async () => {
    readClipDuration.mockResolvedValue(3);
    let failUpload = (_error: Error) => {};
    uploadClipFile.mockImplementationOnce((_url, _file, onProgress) => {
      onProgress(42);
      return new Promise((_resolve, reject) => (failUpload = reject));
    });
    const { getSavedClips } = renderCard();

    selectFile();
    expect(await screen.findByText(/업로드 중 42%/)).toBeInTheDocument();

    failUpload(new Error("network"));
    expect(await screen.findByText("실패했어요")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await waitFor(() => expect(getSavedClips()).toHaveLength(1));
  });

  it("교체할 영상의 업로드가 실패하면 원래 클립을 그대로 두고 안내한다", async () => {
    readClipDuration.mockResolvedValue(3);
    uploadClipFile.mockRejectedValue(new Error("network"));
    const { getSavedClips } = renderCard(SAVED_CLIP);

    selectFile();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "클립을 교체하지 못했어요. 원래 클립은 그대로 있어요.",
      ),
    );
    expect(getSavedClips()).toEqual([SAVED_CLIP]);
    expect(await screen.findByText("완료")).toBeInTheDocument();
  });
});

describe("클립 상태", () => {
  it.each([
    ["trimming", "자르는 중"],
    ["ready", "완료"],
    ["failed", "실패했어요"],
  ] as const)("%s 상태를 노출한다", (trimStatus, text) => {
    renderCard({ ...SAVED_CLIP, trimStatus });

    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("빈 자리는 영상을 올려 달라고 안내한다", () => {
    renderCard();

    expect(screen.getByRole("status")).toHaveTextContent("영상을 올려 주세요");
  });

  it("자르기에 실패한 자리에서 다시 시도하면 같은 구간으로 다시 자른다", async () => {
    renderCard({ ...SAVED_CLIP, trimStatus: "failed" });

    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    await waitFor(() =>
      expect(getRequests("PATCH")).toEqual([
        { url: "/api/drafts/draft-1/clips/clip_1", body: { startTime: 4 } },
      ]),
    );
  });
});

describe("클립 구간 선택", () => {
  it("새 영상은 앞부분을 기본 구간으로 선택하고 시작과 끝 시각을 노출한다", async () => {
    // 이미 클립이 있는 자리를 교체해도 이전 구간을 이어받지 않는다.
    renderCard(SAVED_CLIP);

    selectFile();
    await loadSegmentVideo();

    expect(screen.getByText("0:00.0 ~ 0:03.0")).toBeInTheDocument();
  });

  it("틀의 너비는 자리 길이로 고정되고, 틀을 옮겨 완료를 누르면 그 구간을 저장한다", async () => {
    renderCard();
    selectFile();
    await loadSegmentVideo();
    const frame = screen.getByRole("slider", { name: "구간 위치" });
    expect(frame).toHaveStyle({ width: "30%" });

    vi.spyOn(frame.parentElement!, "getBoundingClientRect").mockReturnValue({
      width: 1000,
      left: 0,
    } as DOMRect);
    frame.setPointerCapture = vi.fn();
    fireEvent.pointerDown(frame, { clientX: 100 });
    fireEvent.pointerMove(frame, { clientX: 500 });
    fireEvent.pointerUp(frame);

    expect(frame).toHaveStyle({ width: "30%", left: "40%" });
    expect(screen.getByText("0:04.0 ~ 0:07.0")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "완료" }));

    await waitFor(() =>
      expect(getRequests("PUT")).toEqual([
        {
          url: "/api/drafts/draft-1/clips/clip_1",
          body: { path: "draft-1/original/new.mp4", startTime: 4 },
        },
      ]),
    );
  });

  it("틀은 영상 끝을 넘어가지 않는다", async () => {
    renderCard();
    selectFile();
    await loadSegmentVideo();
    const frame = screen.getByRole("slider", { name: "구간 위치" });
    vi.spyOn(frame.parentElement!, "getBoundingClientRect").mockReturnValue({
      width: 1000,
      left: 0,
    } as DOMRect);
    frame.setPointerCapture = vi.fn();

    fireEvent.pointerDown(frame, { clientX: 100 });
    fireEvent.pointerMove(frame, { clientX: 5000 });

    expect(screen.getByText("0:07.0 ~ 0:10.0")).toBeInTheDocument();
  });

  it("새로 올린 영상의 창을 완료 없이 닫으면 앞부분을 구간으로 저장한다", async () => {
    renderCard();
    selectFile();
    await loadSegmentVideo();
    expect(getRequests("PUT")).toHaveLength(0);

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(getRequests("PUT")[0]?.body).toMatchObject({ startTime: 0 }),
    );
  });

  it("구간 조정으로 연 창은 저장한 구간에서 시작하고, 완료 없이 닫으면 이전 구간을 유지한다", async () => {
    renderCard(SAVED_CLIP);
    await userEvent.click(screen.getByRole("button", { name: "구간 조정" }));
    await loadSegmentVideo();
    expect(screen.getByText("0:04.0 ~ 0:07.0")).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(requestApiJson).not.toHaveBeenCalled();
  });

  it("영상을 재생하지 못하면 새 주소로 한 번 다시 열고, 그래도 안 되면 다시 시도 버튼을 노출한다", async () => {
    const fetchDraft = vi.fn(async () => ({
      clips: [
        {
          ...SAVED_CLIP,
          url: `https://r2.example/${fetchDraft.mock.calls.length}`,
        },
      ],
    }));
    function Harness() {
      const { data } = useQuery({
        queryKey: draftQueryKey("draft-1"),
        queryFn: fetchDraft,
      });

      return (
        <DraftClipCard
          draftId="draft-1"
          element={ELEMENT}
          clip={data?.clips[0] ?? null}
          isSelected
          onSelect={() => {}}
          highlightToken={null}
        />
      );
    }
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Harness />
      </QueryClientProvider>,
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "구간 조정" }),
    );
    await loadSegmentVideo();
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });

    fireEvent.error(screen.getByLabelText("선택한 구간"));
    await waitFor(() =>
      expect(screen.getByLabelText("선택한 구간")).toHaveAttribute(
        "src",
        "https://r2.example/2",
      ),
    );

    fireEvent.error(screen.getByLabelText("선택한 구간"));
    expect(screen.getByText("영상을 불러오지 못했습니다.")).toBeInTheDocument();
    expect(fetchDraft).toHaveBeenCalledTimes(2);

    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    await loadSegmentVideo();
    expect(screen.getByText("0:03.9 ~ 0:06.9")).toBeInTheDocument();
  });

  it("구간 조정에서 완료를 누르면 원본은 다시 올리지 않고 구간만 저장한다", async () => {
    renderCard(SAVED_CLIP);
    await userEvent.click(screen.getByRole("button", { name: "구간 조정" }));
    await loadSegmentVideo();
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
    await userEvent.click(screen.getByRole("button", { name: "완료" }));

    await waitFor(() =>
      expect(getRequests("PATCH")[0]?.body).toEqual({ startTime: 3.9 }),
    );
    expect(uploadClipFile).not.toHaveBeenCalled();
  });
});
