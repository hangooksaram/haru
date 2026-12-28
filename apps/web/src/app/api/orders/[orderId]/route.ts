import { NextResponse } from "next/server";

import { OrderNotFoundError } from "@/features/order/errors";
import { getOrder } from "@/features/order/service/get-order";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ orderId: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { orderId } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json(
      { error: "인증 정보가 없습니다." },
      { status: 401 },
    );
  }

  try {
    const order = await getOrder(orderId, data.user.id);

    if (!order) throw new OrderNotFoundError(orderId);

    return NextResponse.json({
      order_number: order.orderNumber,
      template_name: order.templateName,
      price: order.price,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
