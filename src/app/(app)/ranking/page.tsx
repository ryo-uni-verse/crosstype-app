import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { modeLabel } from "@/lib/analytics/export";
import { ReviewButton } from "@/components/ranking/review-button";
import { requireUser } from "@/lib/auth/dal";
import { isStaff } from "@/lib/auth/roles";
import { countFlaggedRecords, getLeaderboard, listMyClasses, type RankingFilter } from "@/lib/data/ranking";
import { formatDateTimeJst } from "@/lib/evaluation/format";
import { GAME_MODES, isGameMode, MODE_INFO } from "@/lib/game/modes";
import { SUBJECTS, type SubjectCode } from "@/lib/subjects";

export const metadata: Metadata = { title: "ランキング" };

type SP = Awaited<PageProps<"/ranking">["searchParams"]>;

export default function Page({ searchParams }: PageProps<"/ranking">) {
  return (
    <>
      <PageHeader
        title="ランキング"
        description="実効WPM の自己ベストで順位を付けます（50 打鍵以上のプレイが対象。評価テストは含みません）。"
      />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        {searchParams.then((sp) => (
          <Ranking sp={sp} />
        ))}
      </Suspense>
    </>
  );
}

const one = (v: SP[string]) => (typeof v === "string" ? v : undefined);

function parse(sp: SP): RankingFilter {
  const mode = one(sp.mode);
  const subject = one(sp.subject);
  return {
    mode: isGameMode(mode) ? mode : null,
    subject: SUBJECTS.some((s) => s.code === subject) ? (subject as SubjectCode) : null,
    period: one(sp.period) === "weekly" ? "weekly" : "all",
    classId: /^[0-9a-f-]{36}$/i.test(one(sp.class) ?? "") ? one(sp.class)! : null,
  };
}

function href(f: RankingFilter, patch: Partial<RankingFilter>): string {
  const n = { ...f, ...patch };
  const q = new URLSearchParams();
  if (n.mode) q.set("mode", n.mode);
  if (n.subject) q.set("subject", n.subject);
  if (n.period === "weekly") q.set("period", "weekly");
  if (n.classId) q.set("class", n.classId);
  const s = q.toString();
  return s ? `/ranking?${s}` : "/ranking";
}

function Chip({ active, href, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-lg border px-2.5 py-1 text-sm font-semibold",
        active ? "border-brand bg-brand-soft text-brand-strong" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {children}
    </Link>
  );
}

async function Ranking({ sp }: { sp: SP }) {
  const f = parse(sp);
  const user = await requireUser();
  const staff = isStaff(user.role);
  const [rows, classes, flagged] = await Promise.all([getLeaderboard(f), listMyClasses(), staff ? countFlaggedRecords() : 0]);
  const me = rows.find((r) => r.is_me);
  const reviewable = rows.some((r) => r.can_review);

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <FilterRow label="期間">
          <Chip active={f.period === "all"} href={href(f, { period: "all" })}>総合</Chip>
          <Chip active={f.period === "weekly"} href={href(f, { period: "weekly" })}>今週</Chip>
        </FilterRow>
        <FilterRow label="モード">
          <Chip active={f.mode === null} href={href(f, { mode: null })}>全モード</Chip>
          {GAME_MODES.map((m) => (
            <Chip key={m} active={f.mode === m} href={href(f, { mode: m })}>
              {MODE_INFO[m].name}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label="教科">
          <Chip active={f.subject === null} href={href(f, { subject: null })}>全教科</Chip>
          {SUBJECTS.map((s) => (
            <Chip key={s.code} active={f.subject === s.code} href={href(f, { subject: s.code })}>
              {s.name}
            </Chip>
          ))}
        </FilterRow>
        {classes.length > 0 && (
          <FilterRow label="範囲">
            <Chip active={f.classId === null} href={href(f, { classId: null })}>全体</Chip>
            {classes.map((c) => (
              <Chip key={c.id} active={f.classId === c.id} href={href(f, { classId: c.id })}>
                {c.name}
              </Chip>
            ))}
          </FilterRow>
        )}
      </Card>

      {staff && (
        <Alert tone={flagged > 0 ? "error" : "info"}>
          {flagged > 0 ? `確認が必要な記録が ${flagged} 件あります（とても速い記録はランキングに載る前に確認します）。` : "確認が必要な記録はありません。"}
          <Link href="/ranking/review" className="ml-2 font-semibold underline">
            記録の確認へ
          </Link>
        </Alert>
      )}

      {me && (
        <Alert tone="success" title={`あなたは ${me.rank} 位です`}>
          実効WPM {me.effective_wpm.toFixed(1)}（{modeLabel(me.mode)}・{formatDateTimeJst(me.achieved_at)}）
        </Alert>
      )}

      <Card className="p-0 sm:p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">この条件の記録はまだありません。</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="leaderboard">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="px-4 py-2 font-semibold">順位</th>
                  <th className="px-2 py-2 font-semibold">名前</th>
                  <th className="px-2 py-2 text-right font-semibold">実効WPM</th>
                  <th className="hidden px-2 py-2 text-right font-semibold sm:table-cell">WPM</th>
                  <th className="px-2 py-2 text-right font-semibold">正確率</th>
                  <th className="hidden px-4 py-2 font-semibold md:table-cell">記録</th>
                  {reviewable && <th className="px-4 py-2 font-semibold">確認</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={i}
                    className={cn("border-b border-slate-100", r.is_me && "bg-brand-soft font-semibold")}
                    data-me={r.is_me ? "true" : undefined}
                  >
                    <td className="px-4 py-2 font-mono text-base font-bold tabular-nums">
                      {r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}
                    </td>
                    <td className="px-2 py-2">
                      <span className="text-slate-900">{r.display_name}</span>
                      {r.is_me && <span className="ml-1 text-xs text-brand">（あなた）</span>}
                      <span className="block text-xs font-normal text-slate-500">
                        Lv.{r.level}
                        {r.current_title && `・${r.current_title}`}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right font-mono font-bold tabular-nums">{r.effective_wpm.toFixed(1)}</td>
                    <td className="hidden px-2 py-2 text-right font-mono tabular-nums sm:table-cell">{r.wpm.toFixed(1)}</td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums">{r.accuracy.toFixed(1)}%</td>
                    <td className="hidden px-4 py-2 text-xs font-normal text-slate-500 md:table-cell">
                      {modeLabel(r.mode)}・{formatDateTimeJst(r.achieved_at)}
                    </td>
                    {reviewable && (
                      <td className="px-4 py-2">
                        {r.can_review && <ReviewButton sessionId={r.session_id} name={r.display_name} to="excluded" label="除外" />}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-xs text-slate-500">
        上位 50 人を表示。ランキングに名前を出したくない場合は
        <Link href="/profile" className="mx-1 underline">
          プロフィール
        </Link>
        で掲載をオフにできます（自分の記録は分析ダッシュボードで確認できます）。
      </p>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-12 shrink-0 text-xs font-bold text-slate-500">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
