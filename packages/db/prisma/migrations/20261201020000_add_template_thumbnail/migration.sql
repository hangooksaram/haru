-- AlterTable
ALTER TABLE "templates" ADD COLUMN     "thumbnail_storage_path" TEXT,
ADD COLUMN     "thumbnail_updated_at" TIMESTAMPTZ(6);
