"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

// globals.css의 라이트 모드 기본값
const DEFAULT_COLORS = {
  "--brand": "#ffc970",
  "--primary": "#2b2320",
};

type ThemeVariable = keyof typeof DEFAULT_COLORS;

const THEME_VARIABLES = Object.keys(DEFAULT_COLORS) as ThemeVariable[];

// 개발 환경에서 brand·primary 색을 컬러 피커로 바꿔 보는 패널
export function DevThemePanel() {
  const [colors, setColors] = useState(DEFAULT_COLORS);

  const handleChange = (name: ThemeVariable, value: string) => {
    setColors((prev) => ({ ...prev, [name]: value }));
    document.documentElement.style.setProperty(name, value);
  };

  const handleReset = () => {
    setColors(DEFAULT_COLORS);
    THEME_VARIABLES.forEach((name) =>
      document.documentElement.style.removeProperty(name),
    );
  };

  return (
    <div className="fixed right-4 bottom-4 z-[9999] flex items-center gap-3 rounded-xl border bg-background p-3 shadow-lg">
      {THEME_VARIABLES.map((name) => (
        <label key={name} className="flex items-center gap-2">
          <input
            type="color"
            value={colors[name]}
            onChange={(event) => handleChange(name, event.target.value)}
            className="size-8 cursor-pointer rounded-md border"
          />
          <span className="font-mono text-xs">
            {name.slice(2)} {colors[name]}
          </span>
        </label>
      ))}
      <Button variant="outline" size="sm" onClick={handleReset}>
        초기화
      </Button>
    </div>
  );
}
