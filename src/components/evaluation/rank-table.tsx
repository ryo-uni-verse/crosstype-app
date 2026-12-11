import { cn } from "@/components/ui/cn";
import { RANK_LABEL, rankBasis, RANK_THRESHOLDS } from "@/lib/evaluation/rank";

/**
 * ランク基準表。結果（実効WPM・正確率）を渡すと、各基準の達否と判定されたランクを示す。
 */
export function RankTable({ result }: { result?: { effectiveWpm: number; accuracy: number } }) {
  const basis = result ? rankBasis(result.effectiveWpm, result.accuracy) : null;
  const mark = (ok: boolean) => (
    <span className={ok ? "text-success" : "text-slate-500"} aria-label={ok ? "達成" : "未達"}>
      {ok ? "✓" : "—"}
    </span>
  );
  return (
    <table className="w-full border-collapse text-sm" data-testid="rank-table">
      <thead>
        <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
          <th className="py-1.5 pr-2 font-semibold">ランク</th>
          <th className="py-1.5 pr-2 font-semibold">実効WPM</th>
          <th className="py-1.5 pr-2 font-semibold">正確率</th>
          <th className="py-1.5 font-semibold">目安</th>
        </tr>
      </thead>
      <tbody>
        {RANK_THRESHOLDS.map((t, i) => {
          const row = basis?.rows[i];
          const hit = basis?.rank === t.rank;
          return (
            <tr key={t.rank} className={cn("border-b border-slate-100", hit && "bg-brand-soft font-bold")}>
              <td className="py-1.5 pr-2 font-mono text-base">{t.rank}</td>
              <td className="py-1.5 pr-2 tabular-nums">
                {t.effectiveWpm} 以上 {row && mark(row.speedOk)}
              </td>
              <td className="py-1.5 pr-2 tabular-nums">
                {t.accuracy}% 以上 {row && mark(row.accuracyOk)}
              </td>
              <td className="py-1.5 text-xs text-slate-600">{RANK_LABEL[t.rank]}</td>
            </tr>
          );
        })}
        <tr className={cn(basis?.rank === "D" && "bg-brand-soft font-bold")}>
          <td className="py-1.5 pr-2 font-mono text-base">D</td>
          <td className="py-1.5 pr-2 text-slate-600" colSpan={2}>
            上記以外
          </td>
          <td className="py-1.5 text-xs text-slate-600">{RANK_LABEL.D}</td>
        </tr>
      </tbody>
    </table>
  );
}
