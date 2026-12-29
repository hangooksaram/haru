import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 루트 .claude/CLAUDE.md와 중복/혼동되지 않도록 Next.js의 AI 에이전트 파일 자동 생성을 끈다.
  agentRules: false,
  // 컴포넌트와 훅의 메모이제이션을 자동으로 처리한다.
  reactCompiler: true,
};

export default nextConfig;
