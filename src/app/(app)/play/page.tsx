import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listPracticeSets } from "@/lib/data/question-sets";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = { title: "プレイ" };

export default function PlayPage({ searchParams }: PageProps<"/play">) {
  return (
    <>
      <PageHeader
        title="プレイ"
        description="問題集を選んで練習します。ゲームモード（計測・丁寧・RPG・エンドレス・苦手克服）とクイズ形式は Phase 3 で追加されます。"
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <SetList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SetList({ searchParams }: { searchParams: PageProps<"/play">["searchParams"] }) {
  const { subject: raw } = await searchParams;
  const selected = SUBJECTS.find((s) => s.code === raw)?.code ?? null;
  const sets = await listPracticeSets();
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
          管理者が supabase/seed.sql を実行すると、6教科の公式問題集が追加されます。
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
                    <p className="mt-2 text-xs text-slate-400">{set.isOfficial ? "公式" : "オリジナル"}</p>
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

