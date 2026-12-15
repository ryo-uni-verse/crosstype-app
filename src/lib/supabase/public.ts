import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * Cookie を使わない、未ログイン（anon）の権限のクライアント（Phase 8-A-3）。
 * 誰が読んでも同じ公開データ（科目・単元の名前と並び）を、"use cache" の中で読むために使う。
 * RLS で anon に許しているものしか読めない。
 */
export function createPublicClient() {
  const { url, key } = getSupabaseEnv();
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
