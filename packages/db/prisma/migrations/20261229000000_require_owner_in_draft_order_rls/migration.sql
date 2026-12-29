-- 정책: 서버는 시안 소유자가 아닌 유저의 시안 데이터(텍스트, 사진) 저장·조회·삭제 요청을 거부한다.
-- 기존 정책의 "소유자 없음(user_id IS NULL)이면 허용" 조건을 빼서, 소유자가 없는 시안·주문과
-- 그 사진에는 Supabase로 직접 요청해도 접근할 수 없게 한다.
-- 서버 코드의 소유자 검증(ownedDraftWhere)과 같은 조건이다.
--
-- Supabase에서는 storage.objects의 소유자가 아니라 ALTER POLICY ... RENAME이 거부되므로 지우고 다시 만든다.
-- 정책이 빠진 채로 멈추지 않도록 전체를 한 트랜잭션으로 묶는다.

BEGIN;

-- 시안

DROP POLICY IF EXISTS "drafts_select_own_or_unclaimed" ON "drafts";
DROP POLICY IF EXISTS "drafts_select_own" ON "drafts";
CREATE POLICY "drafts_select_own" ON "drafts"
  FOR SELECT
  TO authenticated, anon
  USING (user_id = (select auth.uid())::text);

DROP POLICY IF EXISTS "draft_photos_select_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "draft_photos_select_own" ON storage.objects;
CREATE POLICY "draft_photos_select_own" ON storage.objects
  FOR SELECT
  TO authenticated, anon
  USING (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "drafts"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

DROP POLICY IF EXISTS "draft_photos_insert_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "draft_photos_insert_own" ON storage.objects;
CREATE POLICY "draft_photos_insert_own" ON storage.objects
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "drafts"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

DROP POLICY IF EXISTS "draft_photos_update_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "draft_photos_update_own" ON storage.objects;
CREATE POLICY "draft_photos_update_own" ON storage.objects
  FOR UPDATE
  TO authenticated, anon
  USING (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "drafts"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  )
  WITH CHECK (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "drafts"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

DROP POLICY IF EXISTS "draft_photos_delete_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "draft_photos_delete_own" ON storage.objects;
CREATE POLICY "draft_photos_delete_own" ON storage.objects
  FOR DELETE
  TO authenticated, anon
  USING (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "drafts"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

-- 주문

DROP POLICY IF EXISTS "orders_select_own_or_unclaimed" ON "orders";
DROP POLICY IF EXISTS "orders_select_own" ON "orders";
CREATE POLICY "orders_select_own" ON "orders"
  FOR SELECT
  TO authenticated, anon
  USING (user_id = (select auth.uid())::text);

DROP POLICY IF EXISTS "order_photos_insert_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "order_photos_insert_own" ON storage.objects;
CREATE POLICY "order_photos_insert_own" ON storage.objects
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "orders"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

DROP POLICY IF EXISTS "order_photos_delete_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "order_photos_delete_own" ON storage.objects;
CREATE POLICY "order_photos_delete_own" ON storage.objects
  FOR DELETE
  TO authenticated, anon
  USING (
    bucket_id = 'draft-photos'
    AND EXISTS (
      SELECT 1 FROM "orders"
      WHERE id = (storage.foldername(name))[1]
        AND user_id = (select auth.uid())::text
    )
  );

COMMIT;
