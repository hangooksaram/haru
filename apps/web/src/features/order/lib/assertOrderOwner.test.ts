import { describe, expect, it } from "vitest";

import { OrderNotFoundError } from "@/features/order/errors";

import { assertOrderOwner } from "./assertOrderOwner";

describe("assertOrderOwner", () => {
  it("본인 주문이면 통과한다", () => {
    expect(() => assertOrderOwner("order-1", "user-1", "user-1")).not.toThrow();
  });

  it("남의 주문이면 없는 주문과 똑같이 거부한다", () => {
    expect(() => assertOrderOwner("order-1", "user-1", "user-2")).toThrow(
      OrderNotFoundError,
    );
  });
});
