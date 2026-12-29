import { OrderNotFoundError } from "@/features/order/errors";

// 정책: 서버는 본인 주문이 아닌 유저의 조회 요청을 거부한다.
// 남의 주문이 존재한다는 사실이 드러나지 않도록 없는 주문과 똑같이 다룬다.
export function assertOrderOwner(
  orderId: string,
  orderUserId: string | null,
  currentUserId: string | null,
): void {
  if (orderUserId !== currentUserId) {
    throw new OrderNotFoundError(orderId);
  }
}
