/** Excel で文字化けしないよう UTF-8 の BOM を付ける */
export const CSV_BOM = "﻿";

export type CsvValue = string | number | boolean | null | undefined;

/**
 * CSV の 1 セル。カンマ・改行・引用符を含む値は引用符で囲む。
 * = + - @ で始まる文字列は Excel が数式として実行しうるので、先頭に ' を付けて無害化する。
 */
export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "はい" : "いいえ";
  let s = value;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const csvRow = (cells: readonly CsvValue[]) => cells.map(csvCell).join(",");

/** 見出し + 行 → BOM 付き・CRLF の CSV 文字列 */
export function toCsv(header: readonly string[], rows: ReadonlyArray<readonly CsvValue[]>): string {
  return CSV_BOM + [csvRow(header), ...rows.map(csvRow)].join("\r\n") + "\r\n";
}
