/**
 * 問題データの網羅状況（科目 › 単元 × 形式・作り手）を docs/COVERAGE.md に書き出す
 *   node scripts/seed-coverage.mts   （npm run seed:coverage）
 *
 * seed の JSON だけを数える（本番 DB で先生が CSV から入れた問題は「問題管理 › 網羅状況」で見る）。
 * 同じ科目に同じ答え・同じ形式の問題が 2 つ以上あれば「重複の候補」として出す。
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { indexCurriculum, loadCurriculum, loadSeedSets, type QuestionKind } from "./build-seed.mts";

const KIND_LABEL: Record<QuestionKind, string> = {
  term: "用語",
  year: "年代",
  formula: "化学式",
  sentence: "例文",
  reorder: "並べ替え",
  cloze: "穴埋め",
  explain: "説明文",
  code: "コード",
};
const KINDS = Object.keys(KIND_LABEL) as QuestionKind[];

export type UnitCoverage = { total: number; aiDraft: number; byKind: Partial<Record<QuestionKind, number>> };

export function coverage() {
  const cur = loadCurriculum();
  const { byId, byLabel } = indexCurriculum(cur);
  const units = new Map<string, UnitCoverage>();
  const seen = new Map<string, string[]>();
  for (const set of loadSeedSets()) {
    if (set.testPool) continue;
    set.questions.forEach((q, i) => {
      const ref = q.unit ?? set.unit;
      const u = ref ? (byId.get(ref) ?? byLabel.get(ref)) : undefined;
      if (!u) return;
      const kind = q.kind ?? set.kind ?? (set.inputType === "code" ? "code" : "term");
      const c = units.get(u.id) ?? { total: 0, aiDraft: 0, byKind: {} };
      c.total += 1;
      if ((q.origin ?? set.origin) === "ai_draft") c.aiDraft += 1;
      c.byKind[kind] = (c.byKind[kind] ?? 0) + 1;
      units.set(u.id, c);
      // 穴埋め・説明文は答え（空欄の語・型の文）が同じでも別の問題になりうるので、お題も含めて比べる
      const dupKey = `${u.courseId}|${kind}|${q.display.trim()}${kind === "cloze" ? `|${q.hint ?? ""}` : ""}`;
      seen.set(dupKey, [...(seen.get(dupKey) ?? []), q.key ?? `${set.key}#${i}`]);
    });
  }
  const duplicates = [...seen.entries()].filter(([, keys]) => keys.length > 1).map(([k, keys]) => ({ what: k, keys }));
  return { cur, units, duplicates };
}

function render(): string {
  const { cur, units, duplicates } = coverage();
  const lines = [
    "# 問題データの網羅状況（seed）",
    "",
    "`npm run seed:coverage` が `supabase/seed/questions/*.json` から生成する。直接編集しない。",
    "評価テスト用プールは数えない。「AI」は AI 下書き（教科担当の確認待ち）の数。",
    "",
  ];
  let grand = 0;
  let grandAi = 0;
  const summary: string[] = ["| 科目 | 問題 | うち AI 下書き | 問題のない単元 |", "|---|--:|--:|--:|"];
  const detail: string[] = [];
  for (const c of cur.courses) {
    const rows: string[] = [];
    let total = 0;
    let ai = 0;
    let empty = 0;
    const walk = (id: string, name: string, depth: number, hasChildren: boolean) => {
      const cov = units.get(id);
      const n = cov?.total ?? 0;
      total += n;
      ai += cov?.aiDraft ?? 0;
      if (n === 0 && !hasChildren) empty += 1;
      const kinds = KINDS.filter((k) => cov?.byKind[k]).map((k) => `${KIND_LABEL[k]} ${cov!.byKind[k]}`).join("・");
      rows.push(`| ${depth ? "　└ " : ""}${name} | ${n || "**0**"} | ${cov?.aiDraft ?? 0} | ${kinds} |`);
    };
    for (const u of c.units) {
      walk(u.id, u.name, 0, !!u.children?.length);
      for (const ch of u.children ?? []) walk(ch.id, ch.name, 1, false);
    }
    grand += total;
    grandAi += ai;
    summary.push(`| ${c.name} | ${total} | ${ai} | ${empty} |`);
    detail.push(`### ${c.name}（${total} 問）`, "", "| 単元 | 問題 | AI | 形式 |", "|---|--:|--:|---|", ...rows, "");
  }
  summary.push(`| **合計** | **${grand}** | **${grandAi}** | |`);
  lines.push("## 科目ごと", "", ...summary, "", "## 単元ごと", "", ...detail);
  lines.push("## 重複の候補", "");
  if (duplicates.length === 0) lines.push("なし", "");
  else for (const d of duplicates) lines.push(`- ${d.what.replace(/\|/g, " / ")}: ${d.keys.join(", ")}`);
  return `${lines.join("\n").trimEnd()}\n`;
}

if (import.meta.main ?? process.argv[1]?.endsWith("seed-coverage.mts")) {
  const out = join(import.meta.dirname, "..", "docs/COVERAGE.md");
  writeFileSync(out, render());
  const { duplicates } = coverage();
  console.log(`docs/COVERAGE.md を生成しました（重複の候補 ${duplicates.length} 件）`);
}
