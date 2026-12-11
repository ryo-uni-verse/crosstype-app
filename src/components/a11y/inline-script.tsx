"use client";

/**
 * 最初の描画の前に実行するインラインスクリプト。クライアントでは text/plain にして
 * React の「script タグを描画した」警告と二重実行を避ける（Next.js の Preventing Flash ガイドの方式）。
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
