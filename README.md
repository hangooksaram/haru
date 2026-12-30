# haru

Notion "개발 > 인프라", "개발 > DB 스키마" 문서를 기반으로 한 프로젝트 뼈대입니다.

## 인프라 결정 사항

- **DB / 인증 / 사진 스토리지**: Supabase (Postgres + Auth + Storage)
- **영상 / 썸네일 스토리지**: Cloudflare R2
- **영상 제작**: Creatomate
- **결제**: 토스페이먼츠
- **배포**: Vercel. 별도 워커·크론 서버는 두지 않고, 배치 작업이 필요하면 Vercel Cron을 쓴다 (현재 등록된 크론은 없음)
- **어드민**: 공개 사이트와 분리된 Next.js 앱(`apps/admin`)
- 자동 클린업 배치(오래된 draft 삭제)는 초기 단계에서는 만들지 않음 — `drafts.status`/`updated_at`만 준비해두고 스토리지 사용량을 봐가며 추가

## 모노레포 구조

| 경로          | 역할                                                                              |
| ------------- | --------------------------------------------------------------------------------- |
| `apps/web`    | 공개 사이트. 프론트엔드 + API 라우트(서버 로직)                                   |
| `apps/admin`  | 운영 도구(포트 3002). 템플릿 검사·등록, 공개·가격·소개 관리, 썸네일 갱신          |
| `packages/db` | Prisma 스키마·마이그레이션과 공용 Prisma 클라이언트. `@haru/db`로 import해서 쓴다 |

## DB 스키마 요약

핵심 원칙: **"시안 확정 = 결제 상품 확정"**. 무료로 누구나 만들고 버리는 시안(`drafts`)과 결제 대상인 주문(`orders`)은 라이프사이클이 달라 테이블을 분리했습니다. 주문을 만들 때 `drafts`의 내용을 `orders`로 복사합니다.

테이블: `users`, `templates`, `drafts` / `draft_photos`, `orders` / `order_photos`, `payments`, `videos`. 시안·주문의 텍스트는 별도 테이블이 아니라 각각의 `texts` JSON 컬럼에 저장합니다.

자세한 컬럼 정의는 [`packages/db/prisma/schema.prisma`](./packages/db/prisma/schema.prisma)와 Notion "DB 스키마" 페이지를 참고하세요.

## 시작하기

```bash
corepack enable
pnpm install
pnpm dev        # 공개 사이트
pnpm dev:admin  # 어드민 (http://localhost:3002)
```

## 검사

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm -r test
```
