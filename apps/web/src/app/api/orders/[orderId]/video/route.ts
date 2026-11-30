import { NextResponse } from "next/server";

import { OrderForbiddenError } from "@/features/order/errors";
import { getOrderVideo } from "@/features/video/service/get-order-video";
import { createServerClient } from "@/lib/supabase/server";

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

    if (!video) {
      return NextResponse.json(
        { error: "주문을 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      video_status: video.videoStatus,
      video_url: video.videoUrl,
      error_message: video.errorMessage,
    });
  } catch (error) {
    if (error instanceof OrderForbiddenError) {
      return NextResponse.json(
        { error: "본인 주문이 아닙니다." },
        { status: 403 },
      );
    }

    throw error;
  }
}
