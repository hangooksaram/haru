-- CreateEnum
CREATE TYPE "ClipTrimStatus" AS ENUM ('trimming', 'ready', 'failed');

-- CreateTable
CREATE TABLE "draft_clips" (
    "id" TEXT NOT NULL,
    "draft_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "start_time" DOUBLE PRECISION NOT NULL,
    "trimmed_storage_path" TEXT NOT NULL,
    "trim_status" "ClipTrimStatus" NOT NULL DEFAULT 'trimming',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "draft_clips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_clips" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,

    CONSTRAINT "order_clips_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "draft_clips_draft_id_name_key" ON "draft_clips"("draft_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "order_clips_order_id_name_key" ON "order_clips"("order_id", "name");

-- AddForeignKey
ALTER TABLE "draft_clips" ADD CONSTRAINT "draft_clips_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "drafts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_clips" ADD CONSTRAINT "order_clips_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- 다른 테이블처럼 RLS를 켠다. 정책이 없으므로 브라우저에서 직접 읽거나 쓸 수 없고, 서버(Prisma)만 접근한다.
ALTER TABLE "draft_clips" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_clips" ENABLE ROW LEVEL SECURITY;
