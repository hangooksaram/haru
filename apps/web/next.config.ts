import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 루트 .claude/CLAUDE.md와 중복/혼동되지 않도록 Next.js의 AI 에이전트 파일 자동 생성을 끈다.
  agentRules: false,
  // 컴포넌트와 훅의 메모이제이션을 자동으로 처리한다.
  reactCompiler: true,
  // 묶어서 빌드하면 ffmpeg 실행 파일의 경로가 실제와 달라져 클립을 자를 수 없다.
  serverExternalPackages: ["ffmpeg-static"],
  // 템플릿 파일은 R2에 있지만 haru 주소로 제공한다.
  // 미리보기 플레이어가 iframe 안의 요소를 읽고 바꾸려면 화면과 같은 도메인이어야 한다.
  async rewrites() {
    const templateBaseUrl = process.env.R2_TEMPLATE_BASE_URL;
    // CI에서는 환경변수 없이 빌드한다.
    if (!templateBaseUrl) return [];

    return [
      {
        source: "/template-files/:path*",
        destination: `${templateBaseUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
