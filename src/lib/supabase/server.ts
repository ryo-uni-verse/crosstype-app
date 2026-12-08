import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * Server Component / Server Action / Route Handler 用クライアント。
 * リクエストごとに新しく生成すること（クライアントの使い回しは禁止）。
 */
export async function createClient() {
  const cookieStore = await cookies();
  // Supabase クライアントは生成直後にセッション読込で Date.now() やネットワーク I/O を行う。
  // Cache Components の（ランタイム）プリレンダー中はここで中断させ、リクエスト時に実行する。
  await io();
  const { url, key } = getSupabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Component からは Cookie を書けない。
          // トークン更新は proxy.ts が担うため、ここでは無視してよい。
        }
      },
    },
  });
}
