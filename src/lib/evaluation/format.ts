/** 日本時間の日時表示（サーバー・クライアント・CSV で同じ書式にする） */
export function formatDateTimeJst(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} ${get("hour")}:${get("minute")}`;
}

/** 経過時間 m:ss */
export function formatSeconds(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** ファイル名用 YYYYMMDD-HHmm（日本時間） */
export function fileStamp(iso: string): string {
  return formatDateTimeJst(iso).replace(/[/:]/g, "").replace(" ", "-");
}
