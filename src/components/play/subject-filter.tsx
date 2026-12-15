"use client";

import { useSearchParams } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { SUBJECTS, type SubjectCode } from "@/lib/subjects";

/**
 * 「プレイ」の教科の絞り込み（Phase 8-A-3）。
 * 以前は教科を押すたびにサーバーでページを作り直していた（約 0.3 秒、押した反応もなかった）。
 * 全教科の一覧を 1 回で受け取り、ブラウザだけで表示を切り替える。
 * 選んだ教科は URL（?subject=）に残すので、戻る・再読み込み・共有でも同じ表示になる
 * （history.pushState は Next.js のルーターと連動し、useSearchParams も更新される。サーバーへの通信はない）。
 */
export function useSelectedSubject(): SubjectCode | null {
  const raw = useSearchParams().get("subject");
  return SUBJECTS.find((s) => s.code === raw)?.code ?? null;
}

export function SubjectFilterNav() {
  const selected = useSelectedSubject();
  const select = (e: MouseEvent<HTMLAnchorElement>, code: SubjectCode | null) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // 新しいタブで開くなどはそのまま
    e.preventDefault();
    window.history.pushState(null, "", code ? `/play?subject=${code}` : "/play");
  };
  return (
    <nav aria-label="教科で絞り込む" className="flex flex-wrap gap-2">
      <FilterLink href="/play" active={selected === null} label="すべて" onClick={(e) => select(e, null)} />
      {SUBJECTS.map((s) => (
        <FilterLink
          key={s.code}
          href={`/play?subject=${s.code}`}
          active={selected === s.code}
          label={s.name}
          dotClass={s.dotClass}
          onClick={(e) => select(e, s.code)}
        />
      ))}
    </nav>
  );
}

function FilterLink({
  href,
  active,
  label,
  dotClass,
  onClick,
}: {
  href: string;
  active: boolean;
  label: string;
  dotClass?: string;
  onClick: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
        active ? "border-brand bg-brand-soft font-semibold text-brand" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100",
      )}
    >
      {dotClass && <span aria-hidden className={cn("size-2 rounded-full", dotClass)} />}
      {label}
    </a>
  );
}

/** 選んだ教科に当てはまるときだけ表示する（subjects のどれか。null は教科混合で、絞り込み中は出さない） */
export function SubjectOnly({ subjects, children }: { subjects: (SubjectCode | null)[]; children: ReactNode }) {
  const selected = useSelectedSubject();
  return !selected || subjects.includes(selected) ? children : null;
}

/** 選んだ教科のときの数（「問題集から選ぶ（N）」） */
export function SubjectCount({ counts, total }: { counts: Partial<Record<SubjectCode, number>>; total: number }) {
  const selected = useSelectedSubject();
  return <>{selected ? (counts[selected] ?? 0) : total}</>;
}

/** 選んだ教科に科目が 1 つもないとき、問題集の一覧を開いておく */
export function SubjectDetails({
  courseSubjects,
  className,
  children,
  ...rest
}: { courseSubjects: SubjectCode[]; className?: string; children: ReactNode } & { "data-testid"?: string }) {
  const selected = useSelectedSubject();
  const open = selected ? !courseSubjects.includes(selected) : courseSubjects.length === 0;
  // 絞り込みを変えたら開き具合も合わせる（key で作り直す。開閉はその後ユーザーが自由に変えられる）
  return (
    <details key={selected ?? "all"} className={className} open={open} {...rest}>
      {children}
    </details>
  );
}

/** 選んだ教科が available に無いときだけ表示する（「この教科の問題は準備中です」） */
export function SubjectMissing({ available, children }: { available: SubjectCode[]; children: ReactNode }) {
  const selected = useSelectedSubject();
  return selected && !available.includes(selected) ? children : null;
}
