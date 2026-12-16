import Link from "next/link";
import { StudentActions } from "@/components/classes/student-actions";
import { buttonClass } from "@/components/ui/button";
import type { ClassOverviewRow } from "@/lib/data/class-overview";

const fmtDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric", timeZone: "Asia/Tokyo" }).format(new Date(iso))
    : "—";
const n1 = (v: number | null) => (v == null ? "—" : Number(v).toFixed(1));

const STATUS_LABEL: Record<ClassOverviewRow["eval_status"] & string, string> = { in_progress: "受験中", submitted: "提出済み", abandoned: "中断" };

/** 教員向け: クラスの生徒ごとの概況表 */
export function ClassOverviewTable({
  classId,
  rows,
  canAccount,
  moveTargets = [],
}: {
  classId: string;
  rows: ClassOverviewRow[];
  canAccount: boolean;
  /** 「別のクラスへ移動」の移動先（自分の担任で、アーカイブしていないほかのクラス） */
  moveTargets?: { id: string; name: string }[];
}) {
  if (rows.length === 0) return <p className="px-4 py-3 text-sm text-slate-500">まだ参加者はいません。</p>;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] text-sm [&_th]:whitespace-nowrap" data-testid="class-overview">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="px-3 py-2 text-right font-semibold">番号</th>
              <th className="px-3 py-2 text-left font-semibold">ニックネーム</th>
              <th className="px-3 py-2 text-left font-semibold">ログインID</th>
              <th className="px-3 py-2 text-right font-semibold">Lv</th>
              <th className="px-3 py-2 text-right font-semibold">最終プレイ</th>
              <th className="px-3 py-2 text-right font-semibold">7日間（回 / 打鍵）</th>
              <th className="px-3 py-2 text-right font-semibold">ベスト実効WPM</th>
              <th className="px-3 py-2 text-right font-semibold">直近正確率</th>
              <th className="px-3 py-2 text-left font-semibold">評価テスト</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((r) => (
              <tr key={r.user_id} data-testid="class-student">
                <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums" data-testid="attendance-no">
                  {r.attendance_no ?? <span className="text-xs text-slate-500">未設定</span>}
                </td>
                <td className="px-3 py-2">
                  <Link href={`/dashboard?student=${r.user_id}`} className="font-medium text-brand hover:underline">
                    {r.display_name}
                  </Link>
                  {r.streak_days > 1 && <span className="ml-1.5 text-xs text-slate-500">{r.streak_days}日連続</span>}
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-slate-600">{r.login_id ?? "（メール登録）"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.level}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmtDate(r.last_played_at)}</td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {r.plays_7d} / {r.keys_7d.toLocaleString("ja-JP")}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{n1(r.best_effective_wpm)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.recent_accuracy == null ? "—" : `${n1(r.recent_accuracy)}%`}</td>
                <td className="px-3 py-2">
                  {r.eval_attempt_id && r.eval_status ? (
                    <Link href={`/test/result/${r.eval_attempt_id}`} className="hover:underline">
                      {r.eval_rank ? <span className="font-bold text-brand">{r.eval_rank}</span> : STATUS_LABEL[r.eval_status]}
                      <span className="ml-1 text-xs text-slate-500">
                        {fmtDate(r.eval_started_at)}
                        {(r.eval_leave_count ?? 0) > 0 && `・離脱${r.eval_leave_count}回`}
                      </span>
                    </Link>
                  ) : (
                    <span className="text-slate-500">未受験</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <StudentActions
                    classId={classId}
                    userId={r.user_id}
                    name={r.display_name}
                    attendanceNo={r.attendance_no ?? null}
                    moveTargets={moveTargets}
                    canAccount={canAccount}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end border-t border-slate-200 px-3 py-2">
        <a href={`/classes/${classId}/export`} className={buttonClass("ghost", "sm")} download>
          クラスの概況を CSV で書き出す
        </a>
      </div>
    </div>
  );
}
