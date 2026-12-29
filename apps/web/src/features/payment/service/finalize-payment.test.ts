import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  PaymentAmountMismatchError,
  PaymentNotSavedError,
  TossPaymentConfirmError,
} from "@/features/payment/errors";

import { finalizePayment } from "./finalize-payment";
import { recoverUserPayments } from "./recover-payment";

import type { SupabaseClient } from "@supabase/supabase-js";

const {
  findOrder,
  findOrdersWithoutVideo,
  updateOrder,
  upsertPayment,
  updatePayment,
  failPayment,
  findPayments,
  softDeleteDraft,
  startVideoRender,
} = vi.hoisted(() => ({
  findOrder: vi.fn(),
  findOrdersWithoutVideo: vi.fn(),
  updateOrder: vi.fn(),
  upsertPayment: vi.fn(),
  updatePayment: vi.fn(),
  failPayment: vi.fn(),
  findPayments: vi.fn(),
  softDeleteDraft: vi.fn(),
  startVideoRender: vi.fn(),
}));

vi.mock("@haru/db", () => {
  const prisma = {
    order: {
      findUnique: findOrder,
      findMany: findOrdersWithoutVideo,
      updateMany: updateOrder,
    },
    payment: {
      upsert: upsertPayment,
      update: updatePayment,
      updateMany: failPayment,
      findMany: findPayments,
    },
    draft: { updateMany: softDeleteDraft },
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };
  return { prisma };
});
vi.mock("@/features/video/service/start-video-render", () => ({
  startVideoRender,
}));

const fetchMock = vi.fn();

function finalize(amount = 10000) {
  return finalizePayment({
    supabase: {} as SupabaseClient,
    orderId: "order-1",
    paymentKey: "payment-key-1",
    amount,
    currentUserId: "user-1",
  });
}

const PENDING_PAYMENT = {
  orderId: "order-1",
  amount: 10000,
  status: "pending",
  pgTransactionId: "old-key",
};

const APPROVED_TOSS_PAYMENT = {
  status: "DONE",
  orderId: "order-1",
  totalAmount: 10000,
  approvedAt: "2026-12-29T10:00:00+09:00",
};

function saveOrder(
  status: "pending_payment" | "paid",
  payment: typeof PENDING_PAYMENT | null = null,
) {
  findOrder.mockResolvedValue({
    id: "order-1",
    userId: "user-1",
    draftId: "draft-1",
    price: 10000,
    status,
    payment,
  });
}

function respondFromToss(status: number, body: unknown = {}) {
  fetchMock.mockImplementation(async () => Response.json(body, { status }));
}

function setUp() {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("TOSS_PAYMENTS_SECRET_KEY", "secret");
  vi.spyOn(console, "error").mockImplementation(() => {});
  saveOrder("pending_payment");
  respondFromToss(200);
  updateOrder.mockResolvedValue({ count: 1 });
  softDeleteDraft.mockResolvedValue({ count: 1 });
  findOrdersWithoutVideo.mockResolvedValue([]);
}

function tearDown() {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
}

describe("결제 후 DB 반영", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("승인 금액이 주문 금액과 다르면 승인을 거부한다", async () => {
    await expect(finalize(1)).rejects.toThrow(PaymentAmountMismatchError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("승인에 성공하면 paymentKey와 orderId를 저장한다", async () => {
    await finalize();

    expect(updatePayment).toHaveBeenCalledWith({
      where: { orderId: "order-1" },
      data: expect.objectContaining({
        status: "paid",
        pgTransactionId: "payment-key-1",
      }),
    });
  });

  it("승인에 성공하면 주문을 결제 완료 상태로 바꾼다", async () => {
    await finalize();

    expect(updateOrder).toHaveBeenCalledWith({
      where: { id: "order-1", status: { not: "paid" } },
      data: { status: "paid" },
    });
  });

  it("승인에 성공하면 영상 제작을 시작한다", async () => {
    await finalize();

    expect(startVideoRender).toHaveBeenCalledTimes(1);
  });

  it("승인에 성공하면 시안을 소프트 삭제한다", async () => {
    await finalize();

    expect(softDeleteDraft).toHaveBeenCalledWith({
      where: { id: "draft-1", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it("승인에 실패하면 시안을 삭제하지 않는다", async () => {
    respondFromToss(400, { code: "REJECT_CARD_PAYMENT", message: "한도 초과" });

    await expect(finalize()).rejects.toThrow(TossPaymentConfirmError);

    expect(softDeleteDraft).not.toHaveBeenCalled();
    expect(updateOrder).not.toHaveBeenCalled();
  });

  it("시안 소프트 삭제에 실패해도 결제 완료 처리는 유지한다", async () => {
    softDeleteDraft.mockRejectedValue(new Error("db"));

    await expect(finalize()).resolves.toBeUndefined();
    expect(updatePayment).toHaveBeenCalledTimes(1);
  });

  it("이미 결제 완료된 주문이면 토스 승인을 다시 호출하지 않고 시안만 소프트 삭제한다", async () => {
    saveOrder("paid");

    await finalize();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(softDeleteDraft).toHaveBeenCalledTimes(1);
  });

  it("승인을 요청하기 전에 paymentKey를 pending으로 저장한다", async () => {
    await finalize();

    expect(upsertPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          orderId: "order-1",
          status: "pending",
          pgTransactionId: "payment-key-1",
        }),
      }),
    );
    expect(upsertPayment.mock.invocationCallOrder[0]).toBeLessThan(
      fetchMock.mock.invocationCallOrder[0],
    );
  });

  it("paymentKey를 저장하지 못하면 승인을 요청하지 않는다", async () => {
    upsertPayment.mockRejectedValue(new Error("db"));

    await expect(finalize()).rejects.toThrow("db");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("승인 뒤 저장에 실패하면 승인된 결제임을 알리고, 다시 요청하면 같은 멱등키로 저장을 마친다", async () => {
    updateOrder.mockRejectedValueOnce(new Error("db"));

    await expect(finalize()).rejects.toThrow(PaymentNotSavedError);
    expect(startVideoRender).not.toHaveBeenCalled();
    await finalize();

    const keys = fetchMock.mock.calls.map(
      ([, init]) => init.headers["Idempotency-Key"],
    );
    expect(keys).toEqual(["order-1:payment-key-1", "order-1:payment-key-1"]);
    expect(updatePayment).toHaveBeenCalledTimes(1);
    expect(startVideoRender).toHaveBeenCalledTimes(1);
  });

  it("웹훅이 결제를 먼저 저장했어도 영상 제작을 시작한다", async () => {
    updateOrder.mockResolvedValue({ count: 0 });
    await finalize();
    expect(updatePayment).not.toHaveBeenCalled();
    expect(startVideoRender).toHaveBeenCalledTimes(1);

    saveOrder("paid");
    await finalize();
    expect(startVideoRender).toHaveBeenCalledTimes(2);
  });

  it("이전 결제가 이미 승인돼 있으면 그 결제로 완료하고 새 결제는 승인하지 않는다", async () => {
    saveOrder("pending_payment", PENDING_PAYMENT);
    respondFromToss(200, APPROVED_TOSS_PAYMENT);

    await finalize();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/payments\/old-key$/);
    expect(updatePayment.mock.calls[0][0].data.pgTransactionId).toBe("old-key");
  });

  it.each([
    [500, "UNKNOWN"],
    [409, "IDEMPOTENT_REQUEST_PROCESSING"],
    [400, "ALREADY_PROCESSED_PAYMENT"],
  ])(
    "토스가 %i %s로 응답하면 승인 거절로 다루지 않는다",
    async (status, code) => {
      respondFromToss(status, { code });

      const error = await finalize().catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(TossPaymentConfirmError);
      expect(updateOrder).not.toHaveBeenCalled();
    },
  );
});

describe("내 영상 진입 시 결제 복구", () => {
  beforeEach(() => {
    setUp();
    findPayments.mockResolvedValue([
      { ...PENDING_PAYMENT, order: { draftId: "draft-1" } },
    ]);
  });
  afterEach(tearDown);

  const recover = () => recoverUserPayments({} as SupabaseClient, "user-1");

  it("토스에서 승인된 결제면 결제 완료로 저장하고 영상 제작을 시작한다", async () => {
    respondFromToss(200, APPROVED_TOSS_PAYMENT);
    findOrdersWithoutVideo.mockResolvedValue([{ id: "order-1" }]);

    expect(await recover()).toBe(1);

    expect(updatePayment.mock.calls[0][0].data).toEqual({
      status: "paid",
      pgTransactionId: "old-key",
      amount: 10000,
      paidAt: new Date("2026-12-29T10:00:00+09:00"),
    });
    expect(softDeleteDraft).toHaveBeenCalledTimes(1);
    expect(startVideoRender).toHaveBeenCalledTimes(1);
  });

  it("웹훅이 결제만 저장한 주문이면 영상 제작을 시작한다", async () => {
    findPayments.mockResolvedValue([]);
    findOrdersWithoutVideo.mockResolvedValue([{ id: "order-1" }]);

    expect(await recover()).toBe(0);

    expect(findOrdersWithoutVideo).toHaveBeenCalledWith({
      where: { userId: "user-1", status: "paid", videos: { none: {} } },
      select: { id: true },
    });
    expect(startVideoRender).toHaveBeenCalledTimes(1);
  });

  it("승인되지 않고 끝난 결제면 실패로 표시하고 주문은 그대로 둔다", async () => {
    respondFromToss(200, { ...APPROVED_TOSS_PAYMENT, status: "EXPIRED" });

    expect(await recover()).toBe(0);

    expect(failPayment).toHaveBeenCalledTimes(1);
    expect(updateOrder).not.toHaveBeenCalled();
  });

  it("토스 조회에 실패하면 아무것도 바꾸지 않아 다음에 다시 시도할 수 있다", async () => {
    respondFromToss(500);

    expect(await recover()).toBe(0);

    expect(failPayment).not.toHaveBeenCalled();
    expect(updateOrder).not.toHaveBeenCalled();
  });
});
