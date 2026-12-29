import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    settings: { next: { rootDir: `${import.meta.dirname}/apps/*/` } },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    // shadcn CLI가 관리하는 파일은 제외한다.
    ignores: ["**/src/components/ui/**"],
    rules: {
      // CLAUDE.md의 import 순서: React/Next → 외부 라이브러리 → @/ → 상대 경로 → import type
      "import/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            ["parent", "sibling", "index"],
            "type",
          ],
          pathGroups: [
            { pattern: "server-only", group: "builtin", position: "before" },
            { pattern: "react", group: "builtin", position: "before" },
            { pattern: "next", group: "builtin", position: "before" },
            { pattern: "next/**", group: "builtin", position: "before" },
            { pattern: "@/**", group: "internal" },
          ],
          pathGroupsExcludedImportTypes: ["type"],
          "newlines-between": "ignore",
        },
      ],
    },
  },
  {
    // 타입 정보가 필요한 규칙. 기다리지 않은 비동기 호출은 실패해도 조용히 묻힌다.
    files: ["apps/*/src/**/*.ts", "apps/*/src/**/*.tsx"],
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
  globalIgnores([
    "**/.next/**",
    "**/next-env.d.ts",
    "**/public/**",
    "**/src/generated/**",
    ".claude/**",
    ".agents/**",
    "poc/**",
  ]),
]);
