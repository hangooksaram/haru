"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { EditingDraftCard } from "./EditingDraftCard";
import { EmptyVideosState } from "./EmptyVideosState";
import { PendingOrderCard } from "./PendingOrderCard";
import { PurchasedOrderCard } from "./PurchasedOrderCard";

import type {
  EditingDraftVideo,
  PendingOrderVideo,
  PurchasedOrderVideo,
} from "@/features/video/types";

// 템플릿 목록의 태그 칩(Button secondary/ghost)과 같은 모양으로 맞춘다
const CHIP_TRIGGER_CLASS =
  "h-8 flex-none rounded-lg px-2.5 text-foreground hover:bg-muted data-active:bg-secondary data-active:text-secondary-foreground data-active:shadow-none dark:hover:bg-muted/50 dark:data-active:border-transparent dark:data-active:bg-secondary dark:data-active:text-secondary-foreground";

type Props = {
  editingDrafts: EditingDraftVideo[];
  pendingOrders: PendingOrderVideo[];
  purchasedOrders: PurchasedOrderVideo[];
};

export function MyVideosTabs({
  editingDrafts,
  pendingOrders,
  purchasedOrders,
}: Props) {
  return (
    <Tabs defaultValue="editing" className="gap-6">
      <TabsList className="h-auto gap-3 bg-transparent p-0">
        <TabsTrigger value="editing" className={CHIP_TRIGGER_CLASS}>
          작성 중
        </TabsTrigger>
        <TabsTrigger value="pending" className={CHIP_TRIGGER_CLASS}>
          결제 대기
        </TabsTrigger>
        <TabsTrigger value="purchased" className={CHIP_TRIGGER_CLASS}>
          구매 완료
        </TabsTrigger>
      </TabsList>
      <TabsContent value="editing">
        {editingDrafts.length === 0 ? (
          <EmptyVideosState
            message="작성 중인 시안이 없어요."
            showBrowseTemplatesButton
          />
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {editingDrafts.map((draft) => (
              <EditingDraftCard key={draft.id} draft={draft} />
            ))}
          </div>
        )}
      </TabsContent>
      <TabsContent value="pending">
        {pendingOrders.length === 0 ? (
          <EmptyVideosState message="결제 대기 중인 주문이 없어요." />
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {pendingOrders.map((order) => (
              <PendingOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </TabsContent>
      <TabsContent value="purchased">
        {purchasedOrders.length === 0 ? (
          <EmptyVideosState message="구매한 영상이 없어요." />
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {purchasedOrders.map((order) => (
              <PurchasedOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
