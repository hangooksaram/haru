-- 토스 승인을 요청하기 전에 paymentKey를 pending으로 먼저 저장한다.
-- 그때는 결제 시각이 없으므로 paid_at을 비워 둘 수 있게 한다.
ALTER TABLE "payments" ALTER COLUMN "paid_at" DROP NOT NULL;
