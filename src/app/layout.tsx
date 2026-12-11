import type { Metadata, Viewport } from "next";
import { DisplayPrefsSync } from "@/components/a11y/display-prefs-sync";
import { InlineScript } from "@/components/a11y/inline-script";
import { DISPLAY_INIT_SCRIPT } from "@/lib/a11y/display";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CrossType — 教科横断タイピング学習",
    template: "%s | CrossType",
  },
  description:
    "高校の主要教科と「情報」の用語を打ちながら覚え、自分の打鍵データを分析して学びを加速させるタイピング学習アプリ。",
};

export const viewport: Viewport = {
  themeColor: "#f8fafc",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-font / data-motion は表示の設定（最初の描画の前にインラインスクリプトが付ける）
    <html lang="ja" className="h-full" suppressHydrationWarning>
      <head>
        <InlineScript html={DISPLAY_INIT_SCRIPT} />
      </head>
      <body className="flex min-h-full flex-col">
        <DisplayPrefsSync />
        {children}
      </body>
    </html>
  );
}
