-- 기존 사진은 데이터 초기화 후 적용한다. (crop은 기본값 없이 항상 값이 있어야 한다)
-- AlterTable
ALTER TABLE "draft_photos" ADD COLUMN     "crop" JSONB NOT NULL;

-- AlterTable
ALTER TABLE "order_photos" ADD COLUMN     "crop" JSONB NOT NULL;
