// @vitest-environment node
import { createHmac } from "crypto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const { findPayment, updateOrder, updatePayment, failPayment } = vi.hoisted(
  () => ({
    findPayment: vi.fn(),
    updateOrder: vi.fn(),
    updatePayment: vi.fn(),
    failPayment: vi.fn(),
  }),
);

vi.mock("@haru/db", () => {
  const prisma = {
    payment: {
      findUnique: findPayment,
      update: updatePayment,
      updateMany: failPayment,
    },
    order: { updateMany: updateOrder },
    draft: { updateMany: vi.fn() },
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };
  return { prisma };
});
vi.mock("@/features/video/service/start-video-render", () => ({
  startVideoRender: vi.fn(),
}));

const SECURITY_KEY = "a".repeat(64);
const fetchMock = vi.fn();

type SendOptions = { key?: string; sentAt?: Date; paymentKey?: string };

function send({
  key = SECURITY_KEY,
  sentAt = new Date(),
  paymentKey = "key-1",
}: SendOptions = {}) {
  const body = JSON.stringify({
    eventType: "PAYMENT_STATUS_CHANGED",
    data: { orderId: "order-1", paymentKey, status: "DONE" },
  });
  const time = sentAt.toISOString();
  const signature = createHmac("sha256", key)
    .update(`${body}:${time}`)
    .digest("base64");

  return POST(
    new Request("https://haru.test/api/webhooks/toss", {
      method: "POST",
      body,
      headers: {
        "tosspayments-webhook-transmission-time": time,
        // 토스는 서명을 여러 개 보낼 수 있다.
        "tosspayments-webhook-signature": `v1:${btoa("x".repeat(32))},v1:${signature}`,
      },
    }),
  );
}

function savePayment(status: "pending" | "paid") {
  findPayment.mockResolvedValue({
    orderId: "order-1",
    amount: 10000,
    status,
    pgTransactionId: "key-1",
    order: { draftId: "draft-1" },
  });
}

function respondFromToss(status: number, paymentStatus = "DONE") {
  fetchMock.mockImplementation(async () =>
    Response.json(
      {
        status: paymentStatus,
        orderId: "order-1",
        totalAmount: 10000,
        approvedAt: "2026-12-29T10:00:00+09:00",
      },
      { status },
    ),
  );
}

describe("토스 결제 웹훅", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("TOSS_PAYMENTS_SECURITY_KEY", SECURITY_KEY);
    vi.stubEnv("TOSS_PAYMENTS_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    updateOrder.mockResolvedValue({ count: 1 });
    savePayment("pending");
    respondFromToss(200);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("저장하지 못한 결제가 토스에서 승인됐으면 결제 완료로 저장한다", async () => {
    expect((await send()).status).toBe(200);

    expect(updateOrder).toHaveBeenCalledTimes(1);
    expect(updatePayment.mock.calls[0][0].data.status).toBe("paid");
  });

  it("웹훅은 승인됐다고 해도 토스 조회 결과가 다르면 결제 완료로 저장하지 않는다", async () => {
    respondFromToss(200, "EXPIRED");

    await send();

    expect(updateOrder).not.toHaveBeenCalled();
  });

  it.each([
    ["서명이 다르면", { key: "b".repeat(64) }],
    ["5분이 지난 웹훅이면", { sentAt: new Date(Date.now() - 6 * 60 * 1000) }],
  ])("%s 거부한다", async (_, options) => {
    expect((await send(options)).status).toBe(401);

    expect(findPayment).not.toHaveBeenCalled();
  });

  it.each([
    ["이미 저장한 결제면", "paid", "key-1"],
    ["저장해 둔 결제와 paymentKey가 다르면", "pending", "key-2"],
  ] as const)(
    "%s 아무것도 바꾸지 않고 200으로 답한다",
    async (_, status, paymentKey) => {
      savePayment(status);

      expect((await send({ paymentKey })).status).toBe(200);

      expect(fetchMock).not.toHaveBeenCalled();
      expect(updateOrder).not.toHaveBeenCalled();
    },
  );

  it("처리에 실패하면 200으로 답하지 않아 토스가 다시 보내게 한다", async () => {
    respondFromToss(500);

    await expect(send()).rejects.toThrow();
  });
});
