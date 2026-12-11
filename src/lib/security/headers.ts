/**
 * 本番用のセキュリティヘッダー（next.config.ts の headers() から使う）。
 *
 * CSP は nonce を使わない方式にしている。nonce は全ページの動的描画が必要で、
 * このアプリが使っている Cache Components（Partial Prerendering）と両立しないため
 * （node_modules/next/dist/docs/app/guides/content-security-policy.md）。
 * Next.js が埋め込むインラインスクリプトのために script-src に 'unsafe-inline' を残し、
 * 代わりに外部オリジンの読み込み・接続先・埋め込み・フォーム送信先を絞る。
 */

export type SecurityHeaderOptions = {
  /** NEXT_PUBLIC_SUPABASE_URL。ブラウザから接続するので connect-src に入れる */
  supabaseUrl?: string;
  /** 開発時は React のデバッグ用に 'unsafe-eval' を許可し、https への昇格をしない */
  isDev?: boolean;
};

function supabaseOrigins(url: string | undefined): string[] {
  if (!url) return [];
  try {
    const u = new URL(url);
    const ws = u.protocol === "https:" ? "wss:" : "ws:";
    return [u.origin, `${ws}//${u.host}`];
  } catch {
    return [];
  }
}

export function buildCsp({ supabaseUrl, isDev = false }: SecurityHeaderOptions = {}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...supabaseOrigins(supabaseUrl)],
    "media-src": ["'self'", "blob:", "data:"],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!isDev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(options: SecurityHeaderOptions = {}): { key: string; value: string }[] {
  const headers = [
    { key: "Content-Security-Policy", value: buildCsp(options) },
    // 古いブラウザ向け（frame-ancestors と同じ意味）
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
  if (!options.isDev) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return headers;
}
