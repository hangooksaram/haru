-- 정책: 주문 사진("{orderId}/..." 경로)은 주문한 본인만 조회할 수 있다.
-- order_photos_select_own_or_unclaimed는 마이그레이션 없이 DB에만 추가돼 있던 정책이다.
-- "소유자 없음(user_id IS NULL)이면 허용" 조건을 빼고, DB를 새로 만들어도 빠지지 않도록 기록으로 남긴다.

BEGIN;

DROP POLICY IF EXISTS "order_photos_select_own_or_unclaimed" ON storage.objects;
DROP POLICY IF EXISTS "order_photos_select_own" ON storage.objects;
CREATE POLICY "order_photos_select_own" ON storage.objects
  FOR SELECT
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
