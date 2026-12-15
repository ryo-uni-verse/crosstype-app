import { masteredRate, SRS_STAGE_LABEL, type RetentionCounts } from "@/lib/game/srs";

/**
 * 記憶の段階の分布（教科ごとの積み上げ横棒）。
 * 段階は順序のある量なので、1 色相の明→暗（未学習は無彩色）で表す。各区間にツールチップ、下に凡例。
 */
const STAGE_FILL = ["#e2e8f0", "#c7d2fe", "#a5b4fc", "#818cf8", "#6366f1", "#4338ca"] as const;

export type RetentionBarRow = RetentionCounts & { name: string };

export function RetentionBars({ rows }: { rows: RetentionBarRow[] }) {
  return (
    <div data-testid="retention-chart">
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[4.5rem_1fr_7.5rem] items-center gap-3 text-sm">
            <span className="text-slate-700">{r.name}</span>
            <div className="flex h-4 gap-[2px] overflow-hidden rounded" role="img" aria-label={ariaLabel(r)}>
              {r.total === 0 ? (
                <span className="h-full w-full bg-slate-100" />
              ) : (
                r.stages.map((n, stage) =>
                  n === 0 ? null : (
                    <span
                      key={stage}
                      title={`${SRS_STAGE_LABEL[stage]}: ${n} 語`}
                      className="h-full first:rounded-l last:rounded-r hover:opacity-80"
                      style={{ width: `${(n / r.total) * 100}%`, background: STAGE_FILL[stage] }}
                    />
                  ),
                )
              )}
            </div>
            <span className="text-right font-mono text-xs text-slate-600 tabular-nums">
              卒業 {r.stages[5]}/{r.total}（{masteredRate(r)}%）
            </span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label="凡例">
        {STAGE_FILL.map((fill, stage) => (
          <li key={stage} className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: fill }} />
            {stage === 0 ? "未学習" : stage === 5 ? "卒業済み（定着済み）" : `${stage}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ariaLabel(r: RetentionBarRow): string {
  const parts = r.stages.map((n, s) => `${SRS_STAGE_LABEL[s]} ${n}`).join("、");
  return `${r.name}: 全 ${r.total} 語のうち ${parts}`;
}
