-- 정책: 유저는 템플릿마다 삭제되지 않은 시안을 1개만 가진다.
-- 계정 연결 충돌로 보관된 시안은 replaced_by_draft_id에 자신을 대체한 시안을 기록한다.

-- 인덱스를 만들기 전에 기존 중복 시안은 (user_id, template_id)별로 최근 수정된 1개만 남기고 소프트 삭제한다.
UPDATE "drafts"
SET "deleted_at" = NOW()
WHERE "id" IN (
  SELECT "id"
  FROM (
    SELECT
      "id",
      ROW_NUMBER() OVER (
        PARTITION BY "user_id", "template_id"
        ORDER BY "updated_at" DESC
      ) AS "rank"
    FROM "drafts"
    WHERE "deleted_at" IS NULL AND "user_id" IS NOT NULL
  ) AS "ranked"
  WHERE "rank" > 1
);

-- AlterTable
ALTER TABLE "drafts" ADD COLUMN "replaced_by_draft_id" TEXT;

-- AddForeignKey
ALTER TABLE "drafts" ADD CONSTRAINT "drafts_replaced_by_draft_id_fkey" FOREIGN KEY ("replaced_by_draft_id") REFERENCES "drafts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE UNIQUE INDEX "drafts_user_id_template_id_active_key" ON "drafts"("user_id", "template_id") WHERE "deleted_at" IS NULL;
