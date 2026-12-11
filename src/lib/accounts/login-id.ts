import { z } from "zod";

/**
 * 生徒のログインID。
 * Supabase Auth にはメール形式の識別子が必要なので、実在しないドメイン（RFC 2606 の .invalid）の
 * 内部アドレスに変換して登録する。このアドレスにメールが送られることはない。
 */
export const STUDENT_EMAIL_DOMAIN = "students.invalid";

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** 全角英数・大文字・前後の空白を吸収する（「２６－１Ａ－０７」→「26-1a-07」） */
export function normalizeLoginId(raw: string): string {
  return raw
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[‐-―−ー]/g, "-");
}

export const isLoginIdLike = (raw: string): boolean => !raw.includes("@");

export const loginIdToEmail = (loginId: string): string => `${normalizeLoginId(loginId)}@${STUDENT_EMAIL_DOMAIN}`;

export const isStudentEmail = (email: string | null | undefined): boolean =>
  !!email && email.toLowerCase().endsWith(`@${STUDENT_EMAIL_DOMAIN}`);

export const loginIdSchema = z
  .string()
  .transform(normalizeLoginId)
  .pipe(
    z
      .string()
      .min(3, "ログインIDは3文字以上です")
      .max(32, "ログインIDは32文字以内です")
      .regex(ID_RE, "ログインIDは半角英数字とハイフンで入力してください"),
  );

/** クラスのログインIDの頭（例: 26-1a） */
export const loginPrefixSchema = z
  .string()
  .transform(normalizeLoginId)
  .pipe(
    z
      .string()
      .min(1, "IDの頭を入力してください")
      .max(20, "IDの頭は20文字以内にしてください")
      .regex(ID_RE, "半角英数字とハイフンで入力してください（例: 26-1a）"),
  );

/** 一度に発行できる上限 */
export const MAX_ISSUE = 60;

/**
 * 「1-40」「1, 3, 5-8」のような番号の指定を、重複のない昇順の番号の配列にする。
 * 不正な指定はエラーメッセージを返す。
 */
export function parseNumberList(raw: string): { numbers: number[] } | { error: string } {
  const text = raw.normalize("NFKC").replace(/[〜～~]/g, "-").replace(/[、，\s]+/g, ",");
  const parts = text.split(",").filter(Boolean);
  if (parts.length === 0) return { error: "番号を入力してください（例: 1-40）" };
  const set = new Set<number>();
  for (const part of parts) {
    const m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(part);
    if (!m) return { error: `「${part}」は番号として読めません（例: 1-40, 45）` };
    const from = Number(m[1]);
    const to = m[2] ? Number(m[2]) : from;
    if (from < 1 || to < from) return { error: `「${part}」の範囲が正しくありません` };
    for (let n = from; n <= to; n++) {
      set.add(n);
      if (set.size > MAX_ISSUE) return { error: `一度に発行できるのは ${MAX_ISSUE} 人までです` };
    }
  }
  return { numbers: [...set].sort((a, b) => a - b) };
}

/** 番号 → ログインID（番号は 2 桁にそろえる。100 以上はそのまま） */
export const buildLoginId = (prefix: string, n: number): string => `${normalizeLoginId(prefix)}-${String(n).padStart(2, "0")}`;

/** 読み間違えやすい文字（0/O, 1/l/I など）を除いた文字 */
const LETTERS = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";

/**
 * 仮パスワード（10 文字、英字と数字を必ず含む）。暗号論的な乱数を使う。
 * 印刷して配るので、読み間違えやすい文字は使わない。
 */
export function generateTempPassword(length = 10): string {
  const all = LETTERS + DIGITS;
  const pick = (chars: string) => {
    const buf = new Uint32Array(1);
    // 剰余の偏りをなくすため、範囲外の値は引き直す
    const limit = Math.floor(0x1_0000_0000 / chars.length) * chars.length;
    do crypto.getRandomValues(buf);
    while (buf[0] >= limit);
    return chars[buf[0] % chars.length];
  };
  for (;;) {
    const s = Array.from({ length }, () => pick(all)).join("");
    if (/[a-z]/.test(s) && /[0-9]/.test(s)) return s;
  }
}
