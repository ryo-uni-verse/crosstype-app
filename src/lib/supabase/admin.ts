import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * サーバー専用の秘密鍵（RLS を通らない）。アカウントの作成・削除・パスワードの再発行と、
 * 公開データのキャッシュ（公開中の公式問題と単元ごとの問題数: lib/data/question-cache.ts。科目・単元マスタは anon で読み、migration 前だけこれを使う。
 * どちらも公開してよい行・列だけに絞って読む）に使う。
 *   SUPABASE_SECRET_KEY（新形式 sb_secret_...）または SUPABASE_SERVICE_ROLE_KEY（旧形式）
 * NEXT_PUBLIC_ を付けないこと（ブラウザに渡ってしまう）。
 * 使う前に必ず、呼び出し元がその操作をしてよいかを利用者自身の権限（RLS / can_manage_user）で確かめる。
 */
export function getSecretKey(): string | null {
  return process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export const isAdminConfigured = (): boolean => getSecretKey() !== null;

export function createAdminClient() {
  const key = getSecretKey();
  if (!key) {
    throw new Error(
      "SUPABASE_SECRET_KEY が未設定です。Supabase の Project Settings → API Keys の Secret key を、" +
        "サーバーの環境変数 SUPABASE_SECRET_KEY に設定してください。",
    );
  }
  const { url } = getSupabaseEnv();
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** パスワードの確認だけに使う、Cookie を書かない一時的なクライアント */
export function createEphemeralClient() {
  const { url, key } = getSupabaseEnv();
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
