/**
 * Supabase の接続設定。NEXT_PUBLIC_ 変数はビルド時にインライン化されるため、
 * process.env.X の形で直接参照する（動的キー参照は不可）。
 */
export function getSupabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase の環境変数が未設定です。.env.example を .env.local にコピーし、" +
        "NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を設定してください。",
    );
  }
  return { url, key };
}
