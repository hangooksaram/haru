import { NextResponse } from "next/server";

import { OrderNotFoundError } from "@/features/order/errors";
import { getOrderVideo } from "@/features/video/service/get-order-video";
import { createServerClient } from "@/lib/supabase/server";
import { toErrorResponse } from "@/lib/toErrorResponse";

type Params = {
  params: Promise<{ orderId: string }>;
};

// 결제 완료 페이지가 영상 제작 상태를 주기적으로 조회한다.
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
    const video = await getOrderVideo(orderId, data.user.id);

    if (!video) throw new OrderNotFoundError(orderId);

    return NextResponse.json({
      video_status: video.videoStatus,
      video_url: video.videoUrl,
      error_message: video.errorMessage,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
