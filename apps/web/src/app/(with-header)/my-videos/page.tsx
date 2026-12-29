import { redirect } from "next/navigation";

import { PaymentRecovery } from "@/features/payment/components/PaymentRecovery";
import { MyVideosTabs } from "@/features/video/components/MyVideosTabs";
import { getEditingDrafts } from "@/features/video/service/get-editing-drafts";
import { getPendingOrders } from "@/features/video/service/get-pending-orders";
import { getPurchasedOrders } from "@/features/video/service/get-purchased-orders";
import { CONTAINER_PADDING_X } from "@/lib/layout";
import { createServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function MyVideosPage() {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    redirect("/login?next=/my-videos");
  }

  const [editingDrafts, pendingOrders, purchasedOrders] = await Promise.all([
    getEditingDrafts(data.user.id),
    getPendingOrders(data.user.id),
    getPurchasedOrders(data.user.id),
  ]);

  // 결제 결과를 저장하지 못했거나, 웹훅이 결제만 저장해 영상 제작이 시작되지 않은 주문이 있을 때
  const needsRecovery =
    pendingOrders.length > 0 ||
    purchasedOrders.some((order) => order.videoStatus === null);

  return (
    <main
      className={cn(
        "mx-auto flex max-w-7xl flex-col gap-10 py-10",
        CONTAINER_PADDING_X,
      )}
    >
      <h1 className="font-heading text-3xl font-extrabold tracking-tight">
        내 영상
      </h1>
      {needsRecovery && <PaymentRecovery />}
      <MyVideosTabs
        editingDrafts={editingDrafts}
        pendingOrders={pendingOrders}
        purchasedOrders={purchasedOrders}
      />
    </main>
  );
}
