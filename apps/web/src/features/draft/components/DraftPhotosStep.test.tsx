import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DraftPhotosStep } from "./DraftPhotosStep";

import type { Draft } from "@/features/draft/types";

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn() },
}));
const { showAutosaveIntroOnce } = vi.hoisted(() => ({
  showAutosaveIntroOnce: vi.fn(),
}));
const { useRouter } = vi.hoisted(() => ({ useRouter: vi.fn() }));
const { useDraftId } = vi.hoisted(() => ({ useDraftId: vi.fn() }));
const { useDraft } = vi.hoisted(() => ({ useDraft: vi.fn() }));
const { useRequireBasicInfo } = vi.hoisted(() => ({
  useRequireBasicInfo: vi.fn(),
}));
const { useTemplate } = vi.hoisted(() => ({ useTemplate: vi.fn() }));
const { useTemplatePhotoElements } = vi.hoisted(() => ({
  useTemplatePhotoElements: vi.fn(),
}));
const { useTemplateClipElements } = vi.hoisted(() => ({
  useTemplateClipElements: vi.fn(),
}));
const { useUploadDraftPhotos } = vi.hoisted(() => ({
  useUploadDraftPhotos: vi.fn(),
}));
const { useReplaceDraftPhoto } = vi.hoisted(() => ({
  useReplaceDraftPhoto: vi.fn(),
}));
const { useSwapDraftPhotos } = vi.hoisted(() => ({
  useSwapDraftPhotos: vi.fn(),
}));
const { useUpdateDraftLastStep } = vi.hoisted(() => ({
  useUpdateDraftLastStep: vi.fn(),
}));
const { useUpdateDraftPhotoCrop } = vi.hoisted(() => ({
  useUpdateDraftPhotoCrop: vi.fn(),
}));
const { useDraftPreviewContext } = vi.hoisted(() => ({
  useDraftPreviewContext: vi.fn(),
}));

vi.mock("@/features/draft/components/TemplateSwitcher", () => ({
  TemplateSwitcher: ({ templateName }: { templateName: string }) => (
    <span>{templateName}</span>
  ),
}));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/features/draft/lib/showAutosaveIntroOnce", () => ({
  showAutosaveIntroOnce,
}));
vi.mock("next/navigation", () => ({ useRouter }));
vi.mock("@/features/draft/components/DraftIdProvider", () => ({ useDraftId }));
vi.mock("@/features/draft/hooks/useRequireBasicInfo", () => ({
  useRequireBasicInfo,
}));
vi.mock("@/features/draft/hooks/useDraft", () => ({ useDraft }));
vi.mock("@/features/template/hooks/useTemplate", () => ({ useTemplate }));
vi.mock("@/features/template/hooks/useTemplatePhotoElements", () => ({
  useTemplatePhotoElements,
}));
vi.mock("@/features/template/hooks/useTemplateClipElements", () => ({
  useTemplateClipElements,
}));
vi.mock("@/features/draft/hooks/useClipTrimStatus", () => ({
  useClipTrimStatus: () => {},
}));
vi.mock("@/features/draft/hooks/useIsDraftClipSaving", () => ({
  useIsDraftClipSaving: () => false,
}));
// 클립 자리의 동작은 DraftClipCard.test.tsx에서 검증한다.
vi.mock("@/features/draft/components/DraftClipCard", () => ({
  DraftClipCard: () => null,
}));
vi.mock("@/features/draft/hooks/useUploadDraftPhotos", () => ({
  useUploadDraftPhotos,
}));
vi.mock("@/features/draft/hooks/useReplaceDraftPhoto", () => ({
  useReplaceDraftPhoto,
}));
vi.mock("@/features/draft/hooks/useSwapDraftPhotos", () => ({
  useSwapDraftPhotos,
}));
vi.mock("@/features/draft/hooks/useUpdateDraftLastStep", () => ({
  useUpdateDraftLastStep,
}));
vi.mock("@/features/draft/hooks/useUpdateDraftPhotoCrop", () => ({
  useUpdateDraftPhotoCrop,
}));
vi.mock("@/features/draft/components/DraftPreviewProvider", () => ({
  useDraftPreviewContext,
  DraftPreviewBinding: () => null,
}));

const LABEL_BY_GROUP: Record<string, string> = {
  couple: "커플 사진",
  newspaper: "신문 사진",
};

function setup(draft: Draft, photoIds: string[], clipIds: string[] = []) {
  const push = vi.fn();
  const selectElement = vi.fn();
  const uploadMutate = vi.fn();
  const replaceMutateAsync = vi.fn().mockResolvedValue({
    id: "photo-0",
    name: "1",
    position: 0,
    url: "/new.jpg",
    isBlurryWarning: false,
  });
  const updateLastStep = vi.fn();
  useRouter.mockReturnValue({ push });
  useUpdateDraftLastStep.mockReturnValue({ mutate: updateLastStep });
  useDraftId.mockReturnValue({
    draftId: "draft-1",
    setDraftId: vi.fn(),
    clearDraftId: vi.fn(),
  });
  useDraft.mockReturnValue({ data: draft, isLoading: false, error: null });
  useTemplate.mockReturnValue({
    data: { id: "template-1", name: "하루 템플릿" },
  });
  useTemplatePhotoElements.mockReturnValue({
    data: photoIds.map((id) => {
      const group = id.split("_")[0];
      return {
        id,
        kind: "photo",
        group,
        label: LABEL_BY_GROUP[group] ?? group,
        defaultValue: "",
        ratio: 1,
      };
    }),
    isLoading: false,
  });
  useTemplateClipElements.mockReturnValue({
    data: clipIds.map((id) => ({
      id,
      kind: "clip",
      label: "아기 영상",
      defaultValue: "",
      ratio: 1,
      duration: 3,
    })),
  });
  useUploadDraftPhotos.mockReturnValue({
    mutate: uploadMutate,
    isPending: false,
  });
  useReplaceDraftPhoto.mockReturnValue({
    mutate: vi.fn(),
    mutateAsync: replaceMutateAsync,
  });
  useSwapDraftPhotos.mockReturnValue({ mutate: vi.fn() });
  useUpdateDraftPhotoCrop.mockReturnValue({ mutate: vi.fn() });
  useDraftPreviewContext.mockReturnValue({
    containerRef: { current: null },
    isLoading: false,
    isBuffering: false,
    error: null,
    activeElementName: null,
    selectElement,
  });

  return {
    push,
    selectElement,
    uploadMutate,
    replaceMutateAsync,
    updateLastStep,
  };
}

function createDraft(photoNames: string[]): Draft {
  return {
    id: "draft-1",
    templateId: "template-1",
    templateName: "템플릿",
    status: "editing",
    photos: photoNames.map((name, index) => ({
      id: `photo-${index}`,
      name,
      position: index,
      url: `/photo-${index}.jpg`,
      crop: { x: 0, y: 0, width: 1, height: 1 },
      croppedUrl: `/photo-${index}-cropped.jpg`,
    })),
    clips: [],
    texts: [],
    lastStep: "photos",
    resumeStep: "photos",
  };
}

describe("DraftPhotosStep", () => {
  it("템플릿의 사진 개수만큼 올리지 않으면 다음으로 이동하지 않는다", async () => {
    const { push } = setup(createDraft(["1"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

    expect(push).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("사진을 모두 업로드해 주세요.");
  });

  it("템플릿의 사진 개수만큼 올리면 다음으로 이동한다", async () => {
    const { push } = setup(createDraft(["1", "2"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

    expect(push).toHaveBeenCalledWith("/next");
  });

  it("클립 자리가 비었거나 실패했으면 다음으로 이동하지 않고 그 자리를 안내한다", async () => {
    const failedDraft: Draft = {
      ...createDraft(["1"]),
      clips: [
        { name: "clip_1", url: "/a.mp4", startTime: 0, trimStatus: "failed" },
      ],
    };

    for (const draft of [createDraft(["1"]), failedDraft]) {
      const { push, selectElement } = setup(draft, ["1"], ["clip_1"]);
      const user = userEvent.setup();
      const { unmount } = render(
        <DraftPhotosStep
          templateId="template-1"
          prevHref="/prev"
          nextHref="/next"
        />,
      );
      await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

      expect(push).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenLastCalledWith(
        "클립을 모두 업로드해 주세요.",
      );
      expect(selectElement).toHaveBeenLastCalledWith("clip_1");
      unmount();
    }
  });

  it("채우지 않은 사진과 클립이 있으면 주 버튼 옆에 남은 수를 보여준다", () => {
    setup(createDraft(["1"]), ["1", "2", "3"], ["clip_1"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    expect(screen.getByText("사진 2장, 클립 1개 남음")).toBeInTheDocument();
  });

  it("클립을 자르는 중에도 다음 단계로 이동할 수 있다", async () => {
    const draft: Draft = {
      ...createDraft(["1"]),
      clips: [
        { name: "clip_1", url: "/a.mp4", startTime: 0, trimStatus: "trimming" },
      ],
    };
    const { push } = setup(draft, ["1"], ["clip_1"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

    expect(push).toHaveBeenCalledWith("/next");
  });

  it("다음 버튼으로 자막 단계로 넘어가면 자막 단계를 last_step으로 저장한다", async () => {
    const { push, updateLastStep } = setup(createDraft(["1", "2"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

    expect(updateLastStep).toHaveBeenCalledWith({
      draftId: "draft-1",
      lastStep: "subtitle",
    });
    expect(push).toHaveBeenCalledWith("/next");
  });

  it("last_step 저장 결과를 기다리지 않고 다음 단계로 이동한다", async () => {
    const { push, updateLastStep } = setup(createDraft(["1", "2"]), ["1", "2"]);
    updateLastStep.mockImplementation((_variables, options) =>
      options?.onError?.(new Error("저장 실패")),
    );
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "다음: 자막 입력" }));

    expect(push).toHaveBeenCalledWith("/next");
  });

  it("결제 화면에서 수정하러 온 경우 사진을 모두 올리면 결제로 돌아간다", async () => {
    const { push } = setup(createDraft(["1", "2"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
        returnToPayment
      />,
    );
    await user.click(screen.getByRole("button", { name: "결제로 돌아가기" }));

    expect(push).toHaveBeenCalledWith("/draft/template-1/payment");
  });

  it("사진이 채워진 요소를 클릭하면 미리보기를 해당 요소 위치로 이동시킨다", async () => {
    const { selectElement } = setup(createDraft(["1"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByAltText("1"));

    expect(selectElement).toHaveBeenCalledWith("1");
  });

  it("사진이 비어 있는 요소를 클릭해도 미리보기를 해당 요소 위치로 이동시킨다", async () => {
    const { selectElement } = setup(createDraft(["1"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );
    await user.click(screen.getByRole("button", { name: "사진 선택" }));

    expect(selectElement).toHaveBeenCalledWith("2");
  });

  it("한꺼번에 올리기로 선택한 파일은 특정 라벨 없이 업로드되어 빈 라벨부터 채워진다", () => {
    const { uploadMutate } = setup(createDraft(["1"]), ["1", "2"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const input = screen
      .getByRole("button", { name: "한꺼번에 올리기" })
      .parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(uploadMutate).toHaveBeenCalledTimes(1);
    const call = uploadMutate.mock.calls[0][0];
    expect(call.label).toBeUndefined();
    expect(call.files).toEqual([file]);
  });

  it("빈 슬롯에 여러 장을 놓으면 1장만 그 슬롯에 한 번 업로드하고 안내한다", async () => {
    const { uploadMutate } = setup(createDraft(["1"]), ["1", "2", "3", "4"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const files = ["a.jpg", "b.jpg", "c.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.drop(screen.getAllByRole("button", { name: "사진 선택" })[0], {
      dataTransfer: { files, types: ["Files"] },
    });

    expect(uploadMutate).toHaveBeenCalledTimes(1);
    const [call, options] = uploadMutate.mock.calls[0];
    expect(call.label).toBe("2");
    expect(call.files).toEqual([files[0]]);

    options.onSuccess({
      added: [],
      rejectedCount: 0,
      blurryLabels: [],
      failedLabels: [],
    });
    expect(
      await screen.findByText(
        "슬롯에는 1장만 올릴 수 있어요. 여러 장은 라벨 영역에 놓아 주세요.",
      ),
    ).toBeInTheDocument();
  });

  it("사진이 있는 슬롯에 놓으면 확인 후 그 사진을 교체한다", async () => {
    const { replaceMutateAsync, uploadMutate } = setup(createDraft(["1"]), [
      "1",
      "2",
    ]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    fireEvent.drop(screen.getByAltText("1"), {
      dataTransfer: { files: [file], types: ["Files"] },
    });

    expect(replaceMutateAsync).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: "교체하기" }));

    expect(replaceMutateAsync).toHaveBeenCalledWith({
      photoId: "photo-0",
      file,
      ratio: 1,
    });
    expect(uploadMutate).not.toHaveBeenCalled();
  });

  it("여러 장을 교체하다 일부만 실패하면 헤더에 저장 실패를 표시하고, 다시 교체에 성공하면 저장됨으로 바꾼다", async () => {
    const { replaceMutateAsync } = setup(
      createDraft(["couple_1", "couple_2"]),
      ["couple_1", "couple_2"],
    );
    // useMutation은 마지막 요청의 상태만 알려 주므로, 앞 요청이 실패해도 성공으로 보인다.
    useReplaceDraftPhoto.mockReturnValue({
      mutateAsync: replaceMutateAsync,
      isPending: false,
      isError: false,
      isSuccess: true,
      submittedAt: 1,
    });
    useUploadDraftPhotos.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      submittedAt: 0,
    });
    replaceMutateAsync.mockRejectedValueOnce(
      new Error("사진 교체에 실패했습니다."),
    );
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const files = ["a.jpg", "b.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.drop(screen.getAllByText("커플 사진")[0], {
      dataTransfer: { files, types: ["Files"] },
    });
    await user.click(await screen.findByRole("button", { name: "교체하기" }));

    expect(
      await screen.findByText("사진 교체에 실패했습니다."),
    ).toBeInTheDocument();
    expect(replaceMutateAsync).toHaveBeenCalledTimes(2);
    expect(screen.getByText("저장 실패")).toBeInTheDocument();

    fireEvent.drop(screen.getAllByText("커플 사진")[0], {
      dataTransfer: { files: [files[0]], types: ["Files"] },
    });
    await user.click(await screen.findByRole("button", { name: "교체하기" }));

    expect(await screen.findByText("저장됨")).toBeInTheDocument();
    expect(screen.queryByText("저장 실패")).not.toBeInTheDocument();
  });

  it("교체 확인을 취소하면 사진을 교체하지 않는다", async () => {
    const { replaceMutateAsync } = setup(createDraft(["1"]), ["1", "2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    fireEvent.drop(screen.getByAltText("1"), {
      dataTransfer: {
        files: [new File(["x"], "a.jpg", { type: "image/jpeg" })],
        types: ["Files"],
      },
    });
    await user.click(await screen.findByRole("button", { name: "취소" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "교체하기" }),
      ).not.toBeInTheDocument(),
    );
    expect(replaceMutateAsync).not.toHaveBeenCalled();
  });

  it("라벨 영역에 놓아 빈 슬롯만 채우면 확인 없이 그 라벨의 빈 슬롯에 올린다", () => {
    const { uploadMutate } = setup(createDraft(["couple_1"]), [
      "couple_1",
      "other_1",
      "couple_2",
      "couple_3",
    ]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const files = ["a.jpg", "b.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.drop(screen.getAllByText("커플 사진")[0], {
      dataTransfer: { files, types: ["Files"] },
    });

    expect(
      screen.queryByRole("button", { name: "교체하기" }),
    ).not.toBeInTheDocument();
    expect(uploadMutate).toHaveBeenCalledTimes(1);
    const call = uploadMutate.mock.calls[0][0];
    expect(call.label).toBe("couple_2");
    expect(call.files).toEqual(files);
  });

  it("라벨 영역에 놓아 기존 사진이 교체되면 확인 후 빈 슬롯은 올리고 기존 사진은 교체한다", async () => {
    const { uploadMutate, replaceMutateAsync } = setup(
      createDraft(["couple_1"]),
      ["couple_1", "couple_2"],
    );
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const files = ["a.jpg", "b.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.drop(screen.getAllByText("커플 사진")[0], {
      dataTransfer: { files, types: ["Files"] },
    });

    expect(uploadMutate).not.toHaveBeenCalled();
    expect(
      await screen.findByText("기존 사진 1장을 교체할까요?"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "교체하기" }));

    expect(uploadMutate.mock.calls[0][0]).toMatchObject({
      label: "couple_2",
      files: [files[0]],
    });
    expect(replaceMutateAsync).toHaveBeenCalledWith({
      photoId: "photo-0",
      file: files[1],
      ratio: 1,
    });
  });

  it("라벨 영역을 누르면 여러 장 파일 창을 열고, 고른 사진은 라벨 영역 규칙대로 채운다", async () => {
    const { uploadMutate, replaceMutateAsync } = setup(
      createDraft(["couple_1"]),
      ["couple_1", "couple_2"],
    );
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const input = screen.getByLabelText("커플 사진 사진 여러 장 선택");
    const openPicker = vi.spyOn(input, "click");
    await user.click(
      screen.getByRole("group", { name: "커플 사진 라벨 영역" }),
    );
    expect(openPicker).toHaveBeenCalledTimes(1);

    const files = ["a.jpg", "b.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.change(input, { target: { files } });

    expect(uploadMutate).not.toHaveBeenCalled();
    expect(
      await screen.findByText("기존 사진 1장을 교체할까요?"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "교체하기" }));

    expect(uploadMutate.mock.calls[0][0]).toMatchObject({
      label: "couple_2",
      files: [files[0]],
    });
    expect(replaceMutateAsync).toHaveBeenCalledWith({
      photoId: "photo-0",
      file: files[1],
      ratio: 1,
    });
  });

  it("라벨 박스 안의 슬롯을 누르면 라벨 영역 파일 창을 열지 않는다", async () => {
    setup(createDraft([]), ["couple_1", "couple_2"]);
    const user = userEvent.setup();

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const openPicker = vi.spyOn(
      screen.getByLabelText("커플 사진 사진 여러 장 선택"),
      "click",
    );
    await user.click(screen.getAllByRole("button", { name: "사진 선택" })[0]);

    expect(openPicker).not.toHaveBeenCalled();
  });

  it("슬롯이 1개인 라벨은 라벨 영역이 아니어서 눌러 고르거나 놓아 올릴 수 없다", () => {
    const { uploadMutate } = setup(createDraft([]), [
      "newspaper_1",
      "couple_1",
      "couple_2",
    ]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    expect(
      screen.queryByRole("group", { name: "신문 사진 라벨 영역" }),
    ).not.toBeInTheDocument();
    fireEvent.drop(screen.getAllByText("신문 사진")[0], {
      dataTransfer: {
        files: [new File(["x"], "a.jpg", { type: "image/jpeg" })],
        types: ["Files"],
      },
    });

    expect(uploadMutate).not.toHaveBeenCalled();
  });

  it("교체 확인 창이 뜨면 남은 자리가 없어 못 올리는 사진 안내를 확인 창 안에 함께 보여준다", async () => {
    setup(createDraft(["couple_1", "couple_2"]), ["couple_1", "couple_2"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const files = ["a.jpg", "b.jpg", "c.jpg"].map(
      (name) => new File(["x"], name, { type: "image/jpeg" }),
    );
    fireEvent.drop(screen.getAllByText("커플 사진")[0], {
      dataTransfer: { files, types: ["Files"] },
    });

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("기존 사진 2장을 교체할까요?");
    expect(dialog).toHaveTextContent("1장은 남은 자리가 없어 올리지 못해요.");
  });

  it("슬롯과 라벨 영역 밖에 놓으면 아무것도 반영하지 않는다", () => {
    const { uploadMutate, replaceMutateAsync } = setup(createDraft(["1"]), [
      "1",
      "2",
    ]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    fireEvent.drop(screen.getByRole("heading", { name: "사진·클립" }), {
      dataTransfer: {
        files: [new File(["x"], "a.jpg", { type: "image/jpeg" })],
        types: ["Files"],
      },
    });

    expect(uploadMutate).not.toHaveBeenCalled();
    expect(replaceMutateAsync).not.toHaveBeenCalled();
  });

  it("모든 슬롯이 차 있으면 한꺼번에 올리기 버튼을 비활성화한다", () => {
    setup(createDraft(["1", "2"]), ["1", "2"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    expect(
      screen.getByRole("button", { name: "한꺼번에 올리기" }),
    ).toBeDisabled();
  });

  it("사진을 올리면 자동 저장 안내를 띄운다", () => {
    setup(createDraft([]), ["1"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const input = screen
      .getByRole("button", { name: "한꺼번에 올리기" })
      .parentElement!.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["x"], "a.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(showAutosaveIntroOnce).toHaveBeenCalled();
  });

  it("상단에 채운 사진 수와 전체 사진 수를 보여준다", () => {
    setup(createDraft(["1"]), ["1", "2", "3"]);

    render(
      <DraftPhotosStep
        templateId="template-1"
        prevHref="/prev"
        nextHref="/next"
      />,
    );

    const heading = screen.getByRole("heading", { name: "사진·클립" });
    expect(heading.nextElementSibling).toHaveTextContent("1 / 3");
  });
});
