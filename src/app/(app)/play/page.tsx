import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeIcon } from "@/components/game/mode-icon";
import { listPracticeSets } from "@/lib/data/question-sets";
import { GAME_MODES, isDedicatedMode, MODE_INFO, type GameMode } from "@/lib/game/modes";

const DEDICATED_HREF: Partial<Record<GameMode, string>> = { weakness: "/play/weakness", review: "/play/review" };
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "プレイ" };

export default function PlayPage({ searchParams }: PageProps<"/play">) {
  return (
    <>
      <PageHeader
        title="プレイ"
        description="問題集を選ぶと、モード（計測・丁寧・RPGバトル・エンドレス）と出題形式（学習・クイズ）を選んでプレイできます。"
      />
      <ModeGuide />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <SetList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SetList({ searchParams }: { searchParams: PageProps<"/play">["searchParams"] }) {
  const { subject: raw } = await searchParams;
  const selected = SUBJECTS.find((s) => s.code === raw)?.code ?? null;
  // 公開中の問題が 1 問もない問題集（確認待ちだけの科目の問題集など）は出さない
  const sets = (await listPracticeSets()).filter((s) => s.questionCount > 0);
  const visible = selected ? sets.filter((s) => s.subject === selected) : sets;

  return (
    <div className="space-y-6">
      <nav aria-label="教科で絞り込む" className="flex flex-wrap gap-2">
        <FilterLink href="/play" active={selected === null} label="すべて" />
        {SUBJECTS.map((s) => (
          <FilterLink key={s.code} href={`/play?subject=${s.code}`} active={selected === s.code} label={s.name} dotClass={s.dotClass} />
        ))}
      </nav>

      {sets.length === 0 && (
        <Alert tone="info" title="問題集がまだ登録されていません">
          管理者が supabase/seed.sql を実行すると、公式問題集が追加されます。
        </Alert>
      )}
      {sets.length > 0 && visible.length === 0 && (
        <Alert tone="info" title="この教科の問題集は準備中です">
          ほかの教科を選ぶか、「すべて」から問題集を選んでください。
        </Alert>
      )}

      {SUBJECTS.filter((s) => !selected || s.code === selected).map((subject) => {
        const list = visible.filter((s) => s.subject === subject.code);
        if (list.length === 0) return null;
        return (
          <section key={subject.code} aria-labelledby={`subject-${subject.code}`}>
            <h2 id={`subject-${subject.code}`} className={cn("flex items-center gap-2 font-bold", subject.textClass)}>
              <span aria-hidden className={cn("size-2.5 rounded-full", subject.dotClass)} />
              {subject.name}
            </h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {list.map((set) => (
                <li key={set.id}>
                  <Link
                    href={`/play/practice?set=${set.id}`}
                    className="block h-full rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold text-slate-900">{set.title}</p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {set.questionCount}問
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{set.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{set.isOfficial ? "公式" : "オリジナル"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ModeGuide() {
  return (
    <section aria-label="モード" className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {GAME_MODES.map((mode) =>
        isDedicatedMode(mode) ? (
          <Link
            key={mode}
            href={DEDICATED_HREF[mode] ?? "/play"}
            className="flex flex-col rounded-xl border-2 border-brand bg-brand-soft p-4 transition-colors hover:bg-indigo-100"
          >
            <span className="flex items-center gap-2 font-bold text-brand">
              <ModeIcon mode={mode} className="size-5" />
              {MODE_INFO[mode].name}
            </span>
            <span className="mt-1 text-xs text-slate-700">{MODE_INFO[mode].tagline}</span>
            <span className="mt-auto pt-2 text-xs font-semibold text-brand">プレイする →</span>
          </Link>
        ) : (
          <div key={mode} className="rounded-xl border border-slate-200 bg-white p-4">
            <span className="flex items-center gap-2 font-bold text-slate-900">
              <ModeIcon mode={mode} className="size-5 text-slate-400" />
              {MODE_INFO[mode].name}
            </span>
            <span className="mt-1 block text-xs text-slate-600">{MODE_INFO[mode].tagline}</span>
          </div>
        ),
      )}
    </section>
  );
}

function FilterLink({ href, active, label, dotClass }: { href: string; active: boolean; label: string; dotClass?: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
        active ? "border-brand bg-brand-soft font-semibold text-brand" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100",
      )}
    >
      {dotClass && <span aria-hidden className={cn("size-2 rounded-full", dotClass)} />}
      {label}
    </Link>
  );
}

