import { Gothic_A1 } from "next/font/google";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { DevThemePanel } from "@/components/DevThemePanel";

import { Providers } from "./providers";

import "./globals.css";

import type { Metadata } from "next";

const gothicA1 = Gothic_A1({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-heading",
});

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  weight: "45 920",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "하루",
  description: "사진 몇 장으로 완성되는 축하 영상",
  openGraph: {
    title: "하루",
    description: "사진 몇 장으로 완성되는 축하 영상",
    siteName: "하루",
    locale: "ko_KR",
    type: "website",
    images: ["/icon.svg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ko"
      className={cn("font-sans", gothicA1.variable, pretendard.variable)}
    >
      <body>
        <Providers>{children}</Providers>
        <Toaster />
        {process.env.NODE_ENV === "development" && <DevThemePanel />}
      </body>
    </html>
  );
}
