import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GrowthChart } from "@/components/analytics/growth-chart";
import { KeyHeatmap } from "@/components/analytics/key-heatmap";
import { RetentionBars } from "@/components/analytics/retention-bars";
import { MasteryBars, OverviewRadar } from "@/components/analytics/overview-radar";
import { StatTile } from "@/components/analytics/segmented";
import { SessionChart } from "@/components/analytics/session-chart";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { masteryOf } from "@/lib/analytics/mastery";
import { overviewAxes } from "@/lib/analytics/overview";
import { getDailyProgress, getKeyStats, getSessions, getSubjectMastery, resolveTarget } from "@/lib/data/analytics";
import { getRetentionSummary } from "@/lib/data/retention";
import { masteredRate } from "@/lib/game/srs";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "分析ダッシュボード" };

export default function Page({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <PageHeader title="分析ダッシュボード" description="自分の打鍵データを集め、分析し、次の学びに活かします。" />
      <Suspense fallback={<Skeleton className="h-[48rem] rounded-xl" />}>
        {searchParams.then(({ student }) => (
          <Dashboard studentId={typeof student === "string" ? student : null} />
        ))}
      </Suspense>
    </>
  );
}

/** 直近の何回分で総合レーダーを出すか */
const RECENT_FOR_RADAR = 20;

async function Dashboard({ studentId }: { studentId: string | null }) {
  const target = await resolveTarget(studentId);
  if (!target) notFound();

  const [daily, sessions, mastery, keyStats, retention] = await Promise.all([
    getDailyProgress(target.id, 730),
    getSessions(target.id, 60),
    getSubjectMastery(target.id),
    getKeyStats(target.id),
    getRetentionSummary(target.id),
  ]);
  // 教科横断は問題がまだ無いうちは表に出さない（0 問の行が並ばないように）
  const shown = SUBJECTS.filter(
    (s) => s.evaluation || retention.some((r) => r.subject === s.code) || mastery.some((m) => m.subject === s.code),
  );
  const retentionRows = shown.map((s) => {
    const r = retention.find((x) => x.subject === s.code);
    return { name: s.name, total: r?.total ?? 0, stages: r?.stages ?? [0, 0, 0, 0, 0, 0], dueToday: r?.dueToday ?? 0 };
  }) satisfies Parameters<typeof RetentionBars>[0]["rows"];
  const retentionAll = retentionRows.reduce(
    (a, r) => ({ total: a.total + r.total, stages: a.stages.map((n, i) => n + r.stages[i]) as typeof a.stages, dueToday: a.dueToday + r.dueToday }),
    { total: 0, stages: [0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number], dueToday: 0 },
  );

  const qs = target.isSelf ? "" : `&student=${target.id}`;
  const totalPlays = daily.reduce((n, d) => n + d.plays, 0);
  const totalKeys = daily.reduce((n, d) => n + d.correctKeys, 0);
  const best = Math.max(0, ...daily.map((d) => d.bestEffectiveWpm));
  const recent = sessions.slice(0, RECENT_FOR_RADAR);
  const masteryRows = shown.map((s) => {
    const row = mastery.find((m) => m.subject === s.code);
    const m = row ? masteryOf(row) : { score: 0, coverage: 0, retention: 0 };
    return { subject: s.code, name: s.name, practiced: (row?.attempts ?? 0) > 0, ...m };
  });
  const axes = overviewAxes({
    recent,
    masteryScores: masteryRows.filter((m) => m.practiced).map((m) => m.score),
  });
  const recentKeys = recent.reduce((n, r) => n + r.correctKeys, 0);
  const recentEff =
    recentKeys > 0 ? recent.reduce((n, r) => n + r.effectiveWpm * r.correctKeys, 0) / recentKeys : null;
  const withSeries = sessions.filter((s) => s.timeSeriesWpm.length >= 3).slice(0, 30);

  return (
    <div className="space-y-6">
      {!target.isSelf && (
        <Alert tone="info" title={`${target.displayName} さんのデータを表示しています`}>
          担任しているクラスの生徒として閲覧しています。<Link href="/classes" className="ml-1 underline">クラスに戻る</Link>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="summary-tiles">
        <StatTile label="プレイ回数" value={totalPlays.toLocaleString("ja-JP")} sub="20 打鍵以上" />
        <StatTile label="総打鍵数" value={totalKeys.toLocaleString("ja-JP")} />
        <StatTile label="自己ベスト（実効WPM）" value={best > 0 ? best.toFixed(1) : "—"} sub="50 打鍵以上のプレイ" />
        <StatTile
          label={`直近 ${RECENT_FOR_RADAR} 回の実効WPM`}
          value={recentEff === null ? "—" : recentEff.toFixed(1)}
          sub="打鍵数で加重平均"
        />
      </div>

      {totalPlays === 0 && (
        <Alert title="まだ分析できるデータがありません">
          <Link href="/play" className="underline">
            プレイ
          </Link>
          すると、速度の推移・苦手なキーなどがここに表示されます。
        </Alert>
      )}

      <Card>
        <CardTitle>長期の成長</CardTitle>
        <p className="mt-1 mb-3 text-sm text-slate-600">日ごと・週ごとの速度と正確率の推移、前回比・初回比の上昇率。</p>
        <GrowthChart daily={daily} />
      </Card>

      <Card>
        <CardTitle>1 プレイ内の速度推移</CardTitle>
        <p className="mt-1 mb-3 text-sm text-slate-600">
          10 秒ごとの WPM から、立ち上がりの速さ・中盤の安定性・終盤の疲れを読み取ります。
        </p>
        <SessionChart
          sessions={withSeries.map((s) => ({
            id: s.id,
            createdAt: s.createdAt,
            mode: s.mode,
            subject: s.subject,
            durationSec: s.durationSec,
            effectiveWpm: s.effectiveWpm,
            timeSeriesWpm: s.timeSeriesWpm,
          }))}
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle>総合レーダー</CardTitle>
          <p className="mt-1 mb-3 text-sm text-slate-600">直近 {RECENT_FOR_RADAR} 回のプレイと教科別習熟度から（各 0〜100）。</p>
          <OverviewRadar axes={axes} />
        </Card>
        <Card>
          <CardTitle>教科別習熟度</CardTitle>
          <p className="mt-1 mb-3 text-sm text-slate-600">
            公式問題集のカバー率（取り組んだ問題の割合）× 50 ＋ 定着率（ミス・ヒントなしで打てた割合）× 50。
          </p>
          <MasteryBars rows={masteryRows} />
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>記憶の段階と卒業</CardTitle>
          <p className="text-sm text-slate-600" data-testid="retention-total">
            卒業済み（定着済み） <span className="font-mono font-bold text-slate-900">{retentionAll.stages[5]}</span> / {retentionAll.total} 語（
            {masteredRate(retentionAll)}%）・今日の復習 <span className="font-mono font-bold text-slate-900">{retentionAll.dueToday}</span> 語
          </p>
        </div>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          間隔反復の段階ごとの用語の数。クイズ形式の復習日にヒントなし・ミスなしで答えると段階が上がり、2 回続くと「卒業済み（定着済み）」になって復習に出なくなります。
          {target.isSelf && (
            <Link href="/play/review" className="ml-1 font-semibold text-brand hover:underline">
              今日の復習へ
            </Link>
          )}
        </p>
        <RetentionBars rows={retentionRows} />
      </Card>

      <Card>
        <CardTitle>キーボード・ヒートマップ</CardTitle>
        <p className="mt-1 mb-3 text-sm text-slate-600">
          キーごとのミス率・平均反応時間。色が濃いキーほど苦手です。苦手克服モードはこのデータから出題します。
        </p>
        <KeyHeatmap rows={keyStats} />
      </Card>

      <Card>
        <CardTitle>生データのダウンロード（CSV）</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          表計算ソフトや Python（pandas）でそのまま読み込めます（UTF-8・BOM 付き、1 行 = 1 件）。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={`/dashboard/export?kind=sessions${qs}`} className={buttonClass("secondary", "sm")} download>
            プレイ履歴
          </a>
          <a href={`/dashboard/export?kind=series${qs}`} className={buttonClass("secondary", "sm")} download>
            10 秒ごとの WPM
          </a>
          <a href={`/dashboard/export?kind=keys${qs}`} className={buttonClass("secondary", "sm")} download>
            キー別統計
          </a>
        </div>
        <dl className="mt-3 grid gap-1 text-xs text-slate-600 sm:grid-cols-[auto_1fr] sm:gap-x-3">
          <dt className="font-semibold">プレイ履歴</dt>
          <dd>日時・モード・教科・時間・正打鍵・ミス・WPM・正確率・実効WPM など（最新 5,000 件）</dd>
          <dt className="font-semibold">10 秒ごとの WPM</dt>
          <dd>プレイ ID・区間番号・区間終了の秒・WPM（縦持ち。プレイ履歴とプレイ ID で結合できます）</dd>
          <dt className="font-semibold">キー別統計</dt>
          <dd>キー・正打鍵数・ミス数・ミス率・平均反応時間（ms）</dd>
        </dl>
      </Card>
    </div>
  );
}
