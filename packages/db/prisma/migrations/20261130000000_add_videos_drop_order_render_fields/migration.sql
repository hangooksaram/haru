-- 정책: 제작 상태는 주문 상태와 별도로 관리한다.
-- 제작 요청 1회를 videos 1 row로 기록하고, 주문에 있던 렌더 관련 컬럼은 제거한다.

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "render_status",
DROP COLUMN "creatomate_render_id",
DROP COLUMN "render_requested_at",
DROP COLUMN "render_attempt_count",
DROP COLUMN "completed_at",
DROP COLUMN "final_video_url";

-- DropEnum
DROP TYPE "OrderRenderStatus";

-- CreateEnum
CREATE TYPE "VideoStatus" AS ENUM ('rendering', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "videos" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "render_id" TEXT,
    "status" "VideoStatus" NOT NULL DEFAULT 'rendering',
    "video_storage_path" TEXT,
    "thumbnail_storage_path" TEXT,
    "error_message" TEXT,
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "videos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "videos_render_id_key" ON "videos"("render_id");

-- CreateIndex
CREATE INDEX "videos_order_id_created_at_idx" ON "videos"("order_id", "created_at");

-- AddForeignKey
ALTER TABLE "videos" ADD CONSTRAINT "videos_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
