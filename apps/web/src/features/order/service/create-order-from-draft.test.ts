import { beforeEach, describe, expect, it, vi } from "vitest";

import { createOrderFromDraft } from "./create-order-from-draft";

import type { SupabaseClient } from "@supabase/supabase-js";

const { db, files } = vi.hoisted(() => ({
  db: {
    findDraft: vi.fn(),
    readDraft: vi.fn(),
    updateDrafts: vi.fn(),
    findOrder: vi.fn(),
    createOrder: vi.fn(),
    updateOrder: vi.fn(),
    deleteOrder: vi.fn(),
    deletePhotos: vi.fn(),
    deleteClips: vi.fn(),
  },
  files: {
    copyPhoto: vi.fn(),
    removePhotos: vi.fn(),
    copyClip: vi.fn(),
    removeClips: vi.fn(),
  },
}));

vi.mock("@haru/db", () => ({
  prisma: {
    draft: {
      findUnique: db.findDraft,
      findUniqueOrThrow: db.readDraft,
      updateMany: db.updateDrafts,
    },
    order: {
      findFirst: db.findOrder,
      create: db.createOrder,
      update: db.updateOrder,
      delete: db.deleteOrder,
    },
    orderPhoto: { deleteMany: db.deletePhotos },
    orderClip: { deleteMany: db.deleteClips },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  },
}));
vi.mock("./order-photo-storage", () => ({
  copyDraftPhotoToOrderPhoto: files.copyPhoto,
  removeOrderPhotoFiles: files.removePhotos,
}));
vi.mock("./order-clip-storage", () => ({
  copyDraftClipToOrderClip: files.copyClip,
}));
vi.mock("@/features/draft/service/draft-clip-storage", () => ({
  deleteDraftClipFilesSafely: files.removeClips,
}));

const supabase = {} as SupabaseClient;
const TEXTS = [{ name: "info_groom", text: "하루" }];
const CROP = { x: 0, y: 0, width: 1, height: 1 };

beforeEach(() => {
  vi.resetAllMocks();
  db.findDraft.mockResolvedValue({ id: "draft-1" });
  db.updateDrafts.mockResolvedValue({ count: 1 });
  db.findOrder.mockResolvedValue(null);
  files.removePhotos.mockResolvedValue(undefined);
  db.readDraft.mockResolvedValue({
    id: "draft-1",
    userId: "user-1",
    templateId: "template-1",
    texts: TEXTS,
    photos: [
      {
        name: "photo_1",
        storagePath: "draft-1/photo.jpg",
        position: 0,
        crop: CROP,
      },
    ],
    clips: [
      {
        name: "clip_1",
        storagePath: "draft-1/original/clip.mov",
        trimmedStoragePath: "draft-1/trimmed/clip.mp4",
        trimStatus: "ready",
        updatedAt: new Date(),
      },
    ],
    template: {
      price: 10000,
      elements: [
        { id: "clip_1", label: "클립", kind: "clip", ratio: 1, duration: 5 },
      ],
    },
  });
});

describe("주문 생성", () => {
  it("시안의 사진·클립·텍스트를 주문으로 복사한다", async () => {
    const { id } = await createOrderFromDraft(supabase, "draft-1", "user-1");

    const { data } = db.createOrder.mock.calls[0][0];
    const [photo] = data.photos.create;
    const [clip] = data.clips.create;

    expect(data.texts).toEqual(TEXTS);
    expect(photo).toMatchObject({ name: "photo_1", position: 0, crop: CROP });
    expect(files.copyPhoto).toHaveBeenCalledWith(
      supabase,
      "draft-1/photo.jpg",
      photo.storagePath,
    );
    expect(clip).toEqual({
      name: "clip_1",
      storagePath: expect.stringMatching(new RegExp(`^${id}/.+\\.mp4$`)),
    });
    expect(files.copyClip.mock.calls).toEqual([
      ["draft-1/trimmed/clip.mp4", clip.storagePath],
    ]);
  });

  it("기존 대기 주문을 재사용하고 사진·클립·텍스트 복사본과 금액을 현재 시안 기준으로 덮어쓴다", async () => {
    db.findOrder.mockResolvedValue({
      id: "order-1",
      status: "pending_payment",
      photos: [{ storagePath: "order-1/old.jpg" }],
      clips: [{ storagePath: "order-1/old.mp4" }],
    });

    const order = await createOrderFromDraft(supabase, "draft-1", "user-1");

    expect(order).toEqual({ id: "order-1" });
    expect(db.createOrder).not.toHaveBeenCalled();
    expect(db.deletePhotos).toHaveBeenCalledWith({
      where: { orderId: "order-1" },
    });
    expect(db.deleteClips).toHaveBeenCalledWith({
      where: { orderId: "order-1" },
    });

    const { data } = db.updateOrder.mock.calls[0][0];
    expect(data).toMatchObject({
      price: 10000,
      texts: TEXTS,
      photos: { create: [{ name: "photo_1" }] },
      clips: { create: [{ name: "clip_1" }] },
    });
    expect(files.copyClip).toHaveBeenCalledWith(
      "draft-1/trimmed/clip.mp4",
      data.clips.create[0].storagePath,
    );
    expect(files.removePhotos).toHaveBeenCalledWith(supabase, [
      "order-1/old.jpg",
    ]);
    expect(files.removeClips).toHaveBeenCalledWith(["order-1/old.mp4"]);
  });

  it("클립을 복사하지 못하면 주문 생성에 실패하고 만든 주문과 사본을 남기지 않는다", async () => {
    files.copyClip.mockRejectedValue(new Error("복사 실패"));

    await expect(
      createOrderFromDraft(supabase, "draft-1", "user-1"),
    ).rejects.toThrow("복사 실패");

    const { data } = db.createOrder.mock.calls[0][0];
    expect(db.deleteOrder).toHaveBeenCalledWith({ where: { id: data.id } });
    expect(files.removeClips).toHaveBeenCalledWith([
      data.clips.create[0].storagePath,
    ]);
  });
});
