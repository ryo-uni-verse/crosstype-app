import type { Metadata, Viewport } from "next";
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
    <html lang="ja" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
