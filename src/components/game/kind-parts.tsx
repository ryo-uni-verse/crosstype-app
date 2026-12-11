import { cn } from "@/components/ui/cn";
import { formulaLabel, formulaParts, reorderUsed, type QuestionLayout } from "@/lib/game/question-kinds";
import { EXPLAIN_TEMPLATE_LABEL, EXPLAIN_TEMPLATE_PATTERN, type ExplainTemplate } from "@/lib/questions/kinds";

/** 化学式（半角で書いた H2O を H₂O のように下付き・上付きで表示する） */
export function FormulaText({ formula, className }: { formula: string; className?: string }) {
  return (
    <span className={cn("font-serif", className)} aria-label={formulaLabel(formula)} data-testid="formula">
      {formulaParts(formula).map((p, i) =>
        p.kind === "sub" ? (
          <sub key={i} className="text-[0.6em]">
            {p.text}
          </sub>
        ) : p.kind === "sup" ? (
          <sup key={i} className="text-[0.6em]">
            {p.text}
          </sup>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </span>
  );
}

/** 並べ替えの語群。打ち終えた語は薄くする */
export function ReorderChips({ layout, progress }: { layout: Extract<QuestionLayout, { type: "reorder" }>; progress: number }) {
  // 正しい順で打ち終えた語を、語群の中から 1 つずつ消し込む
  const usedWords = layout.answerChunks.slice(0, reorderUsed(layout.answerChunks, progress));
  const remaining = [...usedWords];
  const used = layout.chunks.map((c) => {
    const i = remaining.indexOf(c);
    if (i < 0) return false;
    remaining.splice(i, 1);
    return true;
  });
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label="語群" data-testid="reorder-chips">
      {layout.chunks.map((c, i) => (
        <li
          key={i}
          className={cn(
            "rounded-lg border px-3 py-1 font-mono text-lg",
            used[i] ? "border-slate-200 bg-slate-50 text-slate-300 line-through" : "border-indigo-200 bg-brand-soft text-slate-900",
          )}
        >
          {c}
        </li>
      ))}
    </ul>
  );
}

/** 穴埋めの文。空欄に、打ち進めた答え（クイズでは伏せ字）を入れて見せる */
export function ClozeSentence({
  layout,
  filled,
  typedLength,
}: {
  layout: Extract<QuestionLayout, { type: "cloze" }>;
  /** 空欄に表示する文字（学習形式は答え、クイズは伏せ字） */
  filled: string;
  typedLength: number;
}) {
  return (
    <p className="text-center text-xl leading-loose text-slate-900 sm:text-2xl" data-testid="cloze-sentence">
      {layout.before}
      <span className="mx-1 inline-block min-w-16 rounded-md border-b-4 border-brand bg-brand-soft px-2 font-mono" aria-label="空欄">
        <span className="text-brand">{filled.slice(0, typedLength)}</span>
        <span className="text-slate-400">{filled.slice(typedLength)}</span>
      </span>
      {layout.after}
    </p>
  );
}

/** 説明の型（定義する・比較する…）と文の形 */
export function ExplainTemplateBadge({ template }: { template: ExplainTemplate | null }) {
  if (!template) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm" data-testid="explain-template">
      <span className="rounded-full bg-slate-700 px-2.5 py-0.5 text-xs font-bold text-white">{EXPLAIN_TEMPLATE_LABEL[template]}</span>
      <span className="text-slate-600">型: {EXPLAIN_TEMPLATE_PATTERN[template]}</span>
    </p>
  );
}

/** 模範解答。キーワードに印を付ける */
export function KeywordText({ text, keywords }: { text: string; keywords: string[] }) {
  if (keywords.length === 0) return <>{text}</>;
  const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`));
  return (
    <>
      {parts.map((p, i) =>
        keywords.includes(p) ? (
          <mark key={i} className="rounded bg-amber-100 px-0.5 text-slate-900">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** 答え（化学式なら下付き・上付きで） */
export function AnswerText({ layout, text }: { layout: QuestionLayout | undefined; text: string }) {
  return layout?.type === "formula" ? <FormulaText formula={text} /> : <>{text}</>;
}
