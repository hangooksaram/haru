-- 어드민이 등록한 템플릿 파일의 R2 폴더 경로, 화면 비율, 시험 제작에 성공한 시각.
-- 이미 있는 템플릿에는 값이 없으므로 비워 둘 수 있게 한다.
ALTER TABLE "templates" ADD COLUMN "storage_path" TEXT,
ADD COLUMN "aspect_ratio" TEXT,
ADD COLUMN "render_verified_at" TIMESTAMPTZ(6);
