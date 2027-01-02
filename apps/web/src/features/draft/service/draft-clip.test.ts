import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DraftNotFoundError,
  InvalidClipFileError,
  InvalidDraftClipError,
} from "@/features/draft/errors";

import { deleteDraft } from "./delete-draft";
import {
  createClipUploadUrl,
  deleteDraftClip,
  saveDraftClip,
  updateDraftClipStartTime,
} from "./save-draft-clip";
import { trimDraftClip } from "./trim-draft-clip";

import type { SupabaseClient } from "@supabase/supabase-js";

const { db, storage, trimClipFile } = vi.hoisted(() => ({
  db: {
    findDraft: vi.fn(),
    deleteDraft: vi.fn(),
    upsertClip: vi.fn(),
    updateClip: vi.fn(),
    updateManyClips: vi.fn(),
    deleteClip: vi.fn(),
  },
  storage: {
    createDraftClipUploadUrl: vi.fn(),
    getDraftClipSignedUrl: vi.fn(),
    getDraftClipFileMeta: vi.fn(),
    downloadDraftClip: vi.fn(),
    uploadTrimmedClip: vi.fn(),
    deleteDraftClipFiles: vi.fn(),
    deleteDraftClipFilesSafely: vi.fn(),
  },
  trimClipFile: vi.fn(),
}));

vi.mock("@haru/db", () => ({
  prisma: {
    draft: { findUnique: db.findDraft, delete: db.deleteDraft },
    draftClip: {
      upsert: db.upsertClip,
      update: db.updateClip,
      updateMany: db.updateManyClips,
      delete: db.deleteClip,
    },
  },
}));
vi.mock("./draft-clip-storage", () => storage);
vi.mock("./trim-clip-file", () => ({ trimClipFile }));

const OLD_CLIP = {
  id: "clip-row-1",
  draftId: "draft-1",
  name: "clip_1",
  storagePath: "draft-1/original/old.mp4",
  startTime: 1,
  trimmedStoragePath: "draft-1/trimmed/old.mp4",
  trimStatus: "ready",
  updatedAt: new Date(),
};
const NEW_PATH = "draft-1/original/new.mp4";
const TRIM_JOB = {
  clipId: OLD_CLIP.id,
  storagePath: NEW_PATH,
  startTime: 3,
  duration: 5,
  ratio: 1,
  trimmedStoragePath: "draft-1/trimmed/new.mp4",
};

// DB처럼 조회 조건의 userId가 시안 소유자와 같을 때만 시안을 돌려준다.
function saveDraft(clips: (typeof OLD_CLIP)[]) {
  const draft = {
    id: "draft-1",
    status: "editing",
    photos: [],
    clips,
    template: {
      elements: [
        { id: "clip_1", label: "클립", kind: "clip", ratio: 1, duration: 5 },
      ],
    },
  };

  db.findDraft.mockImplementation(async ({ where }) =>
    where.userId === "user-1" ? draft : null,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  db.upsertClip.mockImplementation(async ({ create }) => ({
    ...OLD_CLIP,
    ...create,
  }));
  db.updateClip.mockImplementation(async ({ data }) => ({
    ...OLD_CLIP,
    ...data,
  }));
  storage.getDraftClipFileMeta.mockResolvedValue({
    contentType: "video/mp4",
    size: 1000,
  });
});

describe("클립 저장", () => {
  it("원본과 구간 시작 시각을 따로 저장하고, 템플릿이 정한 길이로 자르기를 맡긴다", async () => {
    saveDraft([]);

    const { trimJob } = await saveDraftClip(
      "draft-1",
      "clip_1",
      { path: NEW_PATH, startTime: 3 },
      "user-1",
    );

    expect(db.upsertClip.mock.calls[0][0].create).toMatchObject({
      storagePath: NEW_PATH,
      startTime: 3,
      trimStatus: "trimming",
    });
    expect(trimJob).toMatchObject({
      storagePath: NEW_PATH,
      startTime: 3,
      duration: 5,
    });
  });

  it("클립을 교체하면 새 클립을 저장한 뒤에 기존 파일을 삭제한다", async () => {
    saveDraft([OLD_CLIP]);

    await saveDraftClip(
      "draft-1",
      "clip_1",
      { path: NEW_PATH, startTime: 0 },
      "user-1",
    );

    expect(storage.deleteDraftClipFilesSafely).toHaveBeenCalledWith([
      OLD_CLIP.trimmedStoragePath,
      OLD_CLIP.storagePath,
    ]);
    expect(db.upsertClip).toHaveBeenCalledBefore(
      storage.deleteDraftClipFilesSafely,
    );
  });

  it("새 클립을 저장하지 못하면 기존 파일을 삭제하지 않는다", async () => {
    saveDraft([OLD_CLIP]);
    db.upsertClip.mockRejectedValue(new Error("db error"));

    await expect(
      saveDraftClip(
        "draft-1",
        "clip_1",
        { path: NEW_PATH, startTime: 0 },
        "user-1",
      ),
    ).rejects.toThrow("db error");
    expect(storage.deleteDraftClipFilesSafely).not.toHaveBeenCalled();
  });

  it("올라온 파일이 없거나 200MB를 넘으면 저장하지 않는다", async () => {
    saveDraft([]);
    const save = () =>
      saveDraftClip(
        "draft-1",
        "clip_1",
        { path: NEW_PATH, startTime: 0 },
        "user-1",
      );

    storage.getDraftClipFileMeta.mockResolvedValue(null);
    await expect(save()).rejects.toThrow(InvalidDraftClipError);

    storage.getDraftClipFileMeta.mockResolvedValue({
      contentType: "video/mp4",
      size: 200 * 1024 * 1024 + 1,
    });
    await expect(save()).rejects.toThrow(InvalidClipFileError);
    expect(db.upsertClip).not.toHaveBeenCalled();
  });

  it("구간을 다시 고르면 원본은 그대로 두고 시작 시각만 바꾼다", async () => {
    saveDraft([OLD_CLIP]);

    const { trimJob } = await updateDraftClipStartTime(
      "draft-1",
      "clip_1",
      4,
      "user-1",
    );

    expect(db.updateClip.mock.calls[0][0].data).not.toHaveProperty(
      "storagePath",
    );
    expect(trimJob).toMatchObject({
      storagePath: OLD_CLIP.storagePath,
      startTime: 4,
    });
    expect(storage.deleteDraftClipFilesSafely).toHaveBeenCalledWith([
      OLD_CLIP.trimmedStoragePath,
    ]);
  });
});

describe("클립 자르기", () => {
  it("자르기를 마치면 완료로, 실패하면 실패로 저장한다", async () => {
    db.updateManyClips.mockResolvedValue({ count: 1 });
    await trimDraftClip(TRIM_JOB);

    vi.spyOn(console, "error").mockImplementation(() => {});
    trimClipFile.mockRejectedValue(new Error("ffmpeg error"));
    await trimDraftClip(TRIM_JOB);

    expect(
      db.updateManyClips.mock.calls.map(([{ data }]) => data.trimStatus),
    ).toEqual(["ready", "failed"]);
  });

  it("자르는 동안 클립이 바뀌거나 삭제되면 만든 파일을 지운다", async () => {
    db.updateManyClips.mockResolvedValue({ count: 0 });

    await trimDraftClip(TRIM_JOB);

    expect(storage.deleteDraftClipFilesSafely).toHaveBeenCalledWith([
      TRIM_JOB.trimmedStoragePath,
    ]);
  });
});

describe("클립 삭제", () => {
  it("클립을 삭제하면 원본과 자른 파일을 함께 삭제한다", async () => {
    saveDraft([OLD_CLIP]);

    await deleteDraftClip("draft-1", "clip_1", "user-1");

    expect(db.deleteClip).toHaveBeenCalled();
    expect(storage.deleteDraftClipFilesSafely).toHaveBeenCalledWith([
      OLD_CLIP.storagePath,
      OLD_CLIP.trimmedStoragePath,
    ]);
  });

  it("시안을 삭제하면 클립 원본과 자른 파일을 함께 삭제한다", async () => {
    saveDraft([OLD_CLIP]);

    await deleteDraft({} as SupabaseClient, "draft-1", "user-1");

    expect(storage.deleteDraftClipFiles).toHaveBeenCalledWith([
      OLD_CLIP.storagePath,
      OLD_CLIP.trimmedStoragePath,
    ]);
  });
});

describe("클립 소유자 검증", () => {
  it("남의 시안에는 클립을 올리거나 저장하거나 삭제할 수 없다", async () => {
    saveDraft([OLD_CLIP]);
    const file = { contentType: "video/mp4", size: 1000 };
    const requests = [
      createClipUploadUrl("draft-1", "clip_1", file, "user-2"),
      saveDraftClip(
        "draft-1",
        "clip_1",
        { path: NEW_PATH, startTime: 0 },
        "user-2",
      ),
      updateDraftClipStartTime("draft-1", "clip_1", 0, "user-2"),
      deleteDraftClip("draft-1", "clip_1", "user-2"),
    ];

    for (const result of await Promise.allSettled(requests)) {
      expect(result).toMatchObject({
        status: "rejected",
        reason: expect.any(DraftNotFoundError),
      });
    }
    expect(storage.createDraftClipUploadUrl).not.toHaveBeenCalled();
    expect(db.upsertClip).not.toHaveBeenCalled();
    expect(db.deleteClip).not.toHaveBeenCalled();
  });

  it("다른 시안의 파일 경로로는 저장할 수 없다", async () => {
    saveDraft([]);

    await expect(
      saveDraftClip(
        "draft-1",
        "clip_1",
        { path: "draft-2/original/a.mp4", startTime: 0 },
        "user-1",
      ),
    ).rejects.toThrow(InvalidDraftClipError);
  });
});
