/**
 * 保存待ちの記録（Phase 8-A-2）。
 * 通信が切れていてプレイ結果を保存できなかったとき、ブラウザ（localStorage）に置いておき、
 * 通信が戻ったら（または次にページを開いたとき）自動で保存し直す。
 *
 * - 保存用の ID（play_starts）は 1 回しか使えず、サーバーで 3 時間たつと消えるので、3 時間を過ぎたものは捨てる
 * - 共用 PC で別の生徒の記録を送らないよう、ユーザー ID と組にして持ち、そのユーザーのものだけ送る
 * - 同じ記録を 2 つの経路（結果画面の「もう一度保存」と自動の再送）から同時に送らないよう、送信中の ID を覚えておく
 */

export const PENDING_SAVES_KEY = "crosstype:pending-saves:v1";
/** play_starts がサーバーで消えるまでの時間 */
export const PENDING_SAVE_TTL_MS = 3 * 60 * 60 * 1000;
/** 置いておく上限（容量の保護） */
const MAX_ENTRIES = 20;

export type PendingSave = {
  /** 保存用の ID（payload.play_token と同じ） */
  token: string;
  userId: string;
  /** 置いた時刻（ミリ秒） */
  at: number;
  payload: Record<string, unknown>;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function storage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // プライベートモードなどで使えない
  }
}

function isEntry(v: unknown): v is PendingSave {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.token === "string" &&
    typeof e.userId === "string" &&
    typeof e.at === "number" &&
    !!e.payload &&
    typeof e.payload === "object"
  );
}

function readAll(s: StorageLike, now: number): PendingSave[] {
  try {
    const raw = JSON.parse(s.getItem(PENDING_SAVES_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(isEntry).filter((e) => now - e.at < PENDING_SAVE_TTL_MS && e.at <= now + 60_000);
  } catch {
    return [];
  }
}

function writeAll(s: StorageLike, entries: PendingSave[]) {
  try {
    s.setItem(PENDING_SAVES_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
  } catch {
    // 容量オーバーなど。保存待ちにできなくても画面の「もう一度保存」は使える
  }
}

/** 保存待ちに加える（同じ ID は置き換え）。置けたら true */
export function addPendingSave(entry: PendingSave, s: StorageLike | null = storage(), now = Date.now()): boolean {
  if (!s) return false;
  writeAll(s, [...readAll(s, now).filter((e) => e.token !== entry.token), entry]);
  return readAll(s, now).some((e) => e.token === entry.token);
}

/** このユーザーの保存待ち（古い順。期限切れは消す） */
export function listPendingSaves(userId: string, s: StorageLike | null = storage(), now = Date.now()): PendingSave[] {
  if (!s) return [];
  const all = readAll(s, now);
  writeAll(s, all); // 期限切れ・壊れた行をここで掃除する
  return all.filter((e) => e.userId === userId);
}

export function removePendingSave(token: string, s: StorageLike | null = storage(), now = Date.now()) {
  if (!s) return;
  writeAll(s, readAll(s, now).filter((e) => e.token !== token));
}

const inFlight = new Set<string>();

/** 送信中の印を付ける。すでに送信中なら false（送らない） */
export function lockSave(token: string): boolean {
  if (inFlight.has(token)) return false;
  inFlight.add(token);
  return true;
}

export function unlockSave(token: string) {
  inFlight.delete(token);
}
