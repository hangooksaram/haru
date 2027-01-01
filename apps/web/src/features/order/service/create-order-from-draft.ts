import { randomUUID } from "crypto";

import { Prisma, prisma } from "@haru/db";

import { DraftNotFoundError } from "@/features/draft/errors";
import { ownedDraftWhere } from "@/features/draft/lib/ownedDraftWhere";
import { resolveClipTrimStatus } from "@/features/draft/lib/resolveClipTrimStatus";
import { deleteDraftClipFilesSafely } from "@/features/draft/service/draft-clip-storage";
import { extractClipElements } from "@/features/template/lib/extractClipElements";
import { VideoRequestInvalidError } from "@/features/video/errors";
import { findVideoRequestErrors } from "@/features/video/lib/findVideoRequestErrors";

import { decideOrderCreationAction } from "../lib/decideOrderCreationAction";
import { generateOrderNumber } from "../lib/generateOrderNumber";
import {
  OrderCreationConflictError,
  TemplatePriceNotSetError,
} from "../errors";
import { copyDraftClipToOrderClip } from "./order-clip-storage";
import {
  copyDraftPhotoToOrderPhoto,
  removeOrderPhotoFiles,
} from "./order-photo-storage";

import type { DraftSavedText } from "@/features/draft/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type DraftPhotoInput = {
  storagePath: string;
  position: number;
  name: string;
  crop: Prisma.JsonValue;
};
type OrderPhotoCopyPaths = DraftPhotoInput & { sourcePath: string };
type DraftClipInput = { name: string; trimmedStoragePath: string };
type OrderClipCopyPaths = {
  name: string;
  storagePath: string;
  sourcePath: string;
};

// 복사 전에 목적지 경로를 미리 계산한다. order_photos 행을 실제 복사보다 먼저
// 만들어야 하므로(아래 createOrderFromDraft 참고), 경로 계산과 복사를 분리한다.
function computeOrderPhotoCopyPaths(
  orderId: string,
  photos: DraftPhotoInput[],
): OrderPhotoCopyPaths[] {
  return photos.map((photo) => {
    const extension = photo.storagePath.split(".").pop();
    const storagePath = `${orderId}/${randomUUID()}${extension ? `.${extension}` : ""}`;

    return {
      storagePath,
      position: photo.position,
      name: photo.name,
      crop: photo.crop,
      sourcePath: photo.storagePath,
    };
  });
}

// 원본은 시안에만 두고, 구간만 자른 파일을 주문으로 복사한다.
function computeOrderClipCopyPaths(
  orderId: string,
  clips: DraftClipInput[],
): OrderClipCopyPaths[] {
  return clips.map(({ name, trimmedStoragePath }) => ({
    name,
    storagePath: `${orderId}/${randomUUID()}.mp4`,
    sourcePath: trimmedStoragePath,
  }));
}

function toOrderClipCreateInput({ name, storagePath }: OrderClipCopyPaths) {
  return { name, storagePath };
}

// 정책: 주문 전환 시 draft_photos의 crop을 order_photos로 그대로 복사한다.
// crop은 NOT NULL이고 draft_photos에서 읽은 객체 그대로라 InputJsonValue로 넘긴다.
function toOrderPhotoCreateInput({
  storagePath,
  position,
  name,
  crop,
}: OrderPhotoCopyPaths) {
  return {
    storagePath,
    position,
    name,
    crop: crop as Prisma.InputJsonValue,
  };
}

// 하나가 실패해도 나머지 복사가 끝날 때까지 기다린다. 먼저 끝내면 정리한 뒤에 복사된 파일이 남는다.
async function copyOrderFilesToStorage(
  supabase: SupabaseClient,
  photos: OrderPhotoCopyPaths[],
  clips: OrderClipCopyPaths[],
): Promise<void> {
  const results = await Promise.allSettled([
    ...photos.map((photo) =>
      copyDraftPhotoToOrderPhoto(supabase, photo.sourcePath, photo.storagePath),
    ),
    ...clips.map((clip) =>
      copyDraftClipToOrderClip(clip.sourcePath, clip.storagePath),
    ),
  ]);

  const failure = results.find(({ status }) => status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
}

// draft를 "converting"으로 잠근다. 잠그기 성공하면 true, 이미 누가 선점했거나 삭제된 시안이면 false.
// converting은 복사 중에만 유지하며(수정 차단·클린업 삭제 방지), 끝나면 editing으로 되돌린다.
async function lockDraft(draftId: string): Promise<boolean> {
  const result = await prisma.draft.updateMany({
    where: { id: draftId, status: "editing", deletedAt: null },
    data: { status: "converting" },
  });
  return result.count > 0;
}

async function unlockDraft(draftId: string): Promise<void> {
  await prisma.draft.updateMany({
    where: { id: draftId, status: "converting" },
    data: { status: "editing" },
  });
}

type OrderSource = {
  draftId: string;
  userId: string | null;
  templateId: string;
  price: number;
  texts: Prisma.InputJsonValue;
  photos: DraftPhotoInput[];
  clips: DraftClipInput[];
};

async function createNewOrder(
  supabase: SupabaseClient,
  source: OrderSource,
): Promise<{ id: string }> {
  const orderId = randomUUID();
  const photoCopyPaths = computeOrderPhotoCopyPaths(orderId, source.photos);
  const clipCopyPaths = computeOrderClipCopyPaths(orderId, source.clips);

  await prisma.order.create({
    data: {
      id: orderId,
      userId: source.userId,
      draftId: source.draftId,
      templateId: source.templateId,
      orderNumber: generateOrderNumber(),
      price: source.price,
      texts: source.texts,
      photos: {
        create: photoCopyPaths.map(toOrderPhotoCreateInput),
      },
      clips: {
        create: clipCopyPaths.map(toOrderClipCreateInput),
      },
    },
  });

  try {
    // order_photos 복사를 허용하는 스토리지 RLS 정책은 orders 행의 존재를 기준으로
    // 소유권을 확인하므로, 주문 행을 먼저 만든 뒤에 실제 파일을 복사해야 한다.
    await copyOrderFilesToStorage(supabase, photoCopyPaths, clipCopyPaths);
  } catch (error) {
    await prisma.order.delete({ where: { id: orderId } });
    await deleteDraftClipFilesSafely(
      clipCopyPaths.map((clip) => clip.storagePath),
    );
    throw error;
  }

  return { id: orderId };
}

// 기존 대기 주문의 사진·클립·텍스트 복사본과 금액을 현재 시안 기준으로 덮어쓴다.
async function overwriteExistingOrder(
  supabase: SupabaseClient,
  existingOrder: {
    id: string;
    photos: { storagePath: string }[];
    clips: { storagePath: string }[];
  },
  source: OrderSource,
): Promise<{ id: string }> {
  const photoCopyPaths = computeOrderPhotoCopyPaths(
    existingOrder.id,
    source.photos,
  );
  const clipCopyPaths = computeOrderClipCopyPaths(
    existingOrder.id,
    source.clips,
  );

  try {
    await copyOrderFilesToStorage(supabase, photoCopyPaths, clipCopyPaths);
  } catch (error) {
    // 새로 복사하다 만 파일만 정리하고, 기존 주문은 그대로 둔다.
    await removeOrderPhotoFiles(
      supabase,
      photoCopyPaths.map((photo) => photo.storagePath),
    ).catch(() => undefined);
    await deleteDraftClipFilesSafely(
      clipCopyPaths.map((clip) => clip.storagePath),
    );
    throw error;
  }

  await prisma.$transaction([
    prisma.orderPhoto.deleteMany({ where: { orderId: existingOrder.id } }),
    prisma.orderClip.deleteMany({ where: { orderId: existingOrder.id } }),
    prisma.order.update({
      where: { id: existingOrder.id },
      data: {
        templateId: source.templateId,
        price: source.price,
        texts: source.texts,
        photos: {
          create: photoCopyPaths.map(toOrderPhotoCreateInput),
        },
        clips: {
          create: clipCopyPaths.map(toOrderClipCreateInput),
        },
      },
    }),
  ]);

  // DB 반영이 끝난 뒤 이전 복사 파일을 지운다. 주문은 이미 최신 상태라 실패해도 중단하지 않는다.
  await removeOrderPhotoFiles(
    supabase,
    existingOrder.photos.map((photo) => photo.storagePath),
  ).catch((error) => {
    console.error("[createOrderFromDraft] 이전 주문 사진 삭제 실패", error);
  });
  await deleteDraftClipFilesSafely(
    existingOrder.clips.map((clip) => clip.storagePath),
  );

  return { id: existingOrder.id };
}

export async function createOrderFromDraft(
  supabase: SupabaseClient,
  draftId: string,
  currentUserId: string | null,
): Promise<{ id: string }> {
  const ownedDraft = await prisma.draft.findUnique({
    where: { id: draftId, ...ownedDraftWhere(currentUserId) },
    select: { id: true },
  });

  if (!ownedDraft) throw new DraftNotFoundError(draftId);

  // 검증한 뒤 복사하기 전에 다른 탭에서 클립을 바꾸면 복사할 파일이 사라지므로, 시안을 잠근 뒤에 읽는다.
  const isLocked = await lockDraft(draftId);
  if (!isLocked) {
    throw new OrderCreationConflictError(draftId);
  }

  try {
    const draft = await prisma.draft.findUniqueOrThrow({
      where: { id: draftId },
      include: {
        photos: true,
        clips: true,
        template: { select: { price: true, elements: true } },
      },
    });

    // 정책: 서버는 영상 요청 검증을 통과하지 못하면 주문 생성을 거부한다.
    const { errors: videoErrors } = findVideoRequestErrors({
      templateElements: draft.template.elements,
      texts: draft.texts as DraftSavedText[],
      photoNames: draft.photos.map(({ name }) => name),
      clips: draft.clips.map((clip) => ({
        name: clip.name,
        trimStatus: resolveClipTrimStatus(clip, new Date()),
      })),
    });
    if (videoErrors.length > 0) {
      throw new VideoRequestInvalidError(videoErrors.join("; "));
    }

    const templatePrice = draft.template.price;
    if (templatePrice == null) {
      throw new TemplatePriceNotSetError(draft.templateId);
    }

    // 템플릿에서 없어진 자리의 클립은 검증하지 않아 자른 파일이 없을 수 있으므로 복사하지 않는다.
    const clipNames = new Set(
      extractClipElements(draft.template.elements).map(({ id }) => id),
    );

    const existingOrder = await prisma.order.findFirst({
      where: { draftId, status: "pending_payment" },
      include: { photos: true, clips: true },
    });

    const source: OrderSource = {
      draftId: draft.id,
      userId: draft.userId,
      templateId: draft.templateId,
      price: templatePrice,
      // drafts.texts는 스키마상 NOT NULL(default "[]")이라 null일 수 없다.
      texts: draft.texts as Prisma.InputJsonValue,
      photos: draft.photos,
      clips: draft.clips.filter(({ name }) => clipNames.has(name)),
    };

    if (
      existingOrder &&
      decideOrderCreationAction(existingOrder.status) === "reuse"
    ) {
      return await overwriteExistingOrder(supabase, existingOrder, source);
    }

    return await createNewOrder(supabase, source);
  } finally {
    await unlockDraft(draftId);
  }
}
