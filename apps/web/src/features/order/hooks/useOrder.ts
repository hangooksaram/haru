"use client";

import { useQuery } from "@tanstack/react-query";

import { OrderForbiddenError } from "@/features/order/errors";
import { ApiError, requestApiJson } from "@/lib/requestApi";

type OrderSummary = {
  orderNumber: string;
  templateName: string;
  price: number;
};

type OrderResponse = {
  order_number: string;
  template_name: string;
  price: number;
};

export function useOrder(orderId: string | null) {
  return useQuery({
    queryKey: ["order", orderId],
    queryFn: async (): Promise<OrderSummary> => {
      const data = await requestApiJson<OrderResponse>(
        `/api/orders/${orderId}`,
        { errorMessage: "주문을 불러오지 못했습니다." },
      ).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 403) {
          throw new OrderForbiddenError(orderId ?? "");
        }
        throw error;
      });

      return {
        orderNumber: data.order_number,
        templateName: data.template_name,
        price: data.price,
      };
    },
    enabled: orderId !== null,
  });
}
