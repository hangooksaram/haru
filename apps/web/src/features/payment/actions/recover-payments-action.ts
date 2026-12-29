"use server";

import { createServerClient } from "@/lib/supabase/server";

import { recoverUserPayments } from "../service/recover-payment";

// 본인 주문 중 승인 결과를 저장하지 못한 결제를 복구하고 빠진 영상 제작을 시작한다. 복구한 결제 건수를 돌려준다.
export async function recoverPaymentsAction(): Promise<number> {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user || data.user.is_anonymous) return 0;

  return recoverUserPayments(supabase, data.user.id);
}
