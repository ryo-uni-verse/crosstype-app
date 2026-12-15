"use client";

import { startTransition, useActionState, useEffect, useMemo, useState } from "react";
import { saveRange } from "@/app/(app)/play/range-actions";
import { useStartRange } from "./start-range";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { masteredPercent, questionTotal, unlearned, type UnitCounts, type UnitNode } from "@/lib/game/curriculum-progress";

/** 単元を選んで練習する（親の単元を選ぶと、その下の単元もまとめて出題する） */
export function CourseRangeForm({ units, initialSelected }: { units: UnitNode[]; initialSelected: string[] }) {
  const [selected, setSelected] = useState(() => new Set(initialSelected));
  const { start, prefetch, pending: starting } = useStartRange();
  const [saveState, saveAction, saving] = useActionState(saveRange, null);
  const [name, setName] = useState("");

  const flat = useMemo(() => flatten(units), [units]);
  // 親が選ばれていれば子も含まれる
  const covered = useMemo(() => {
    const out = new Set<string>();
    const walk = (nodes: UnitNode[], parentOn: boolean) => {
      for (const n of nodes) {
        const on = parentOn || selected.has(n.id);
        if (on) out.add(n.id);
        walk(n.children, on);
      }
    };
    walk(units, false);
    return out;
  }, [units, selected]);
  const questionCount = flat
    .filter((n) => selected.has(n.node.id) && !n.ancestors.some((a) => selected.has(a)))
    .reduce((sum, n) => sum + questionTotal(n.node.counts), 0);

  const toggle = (node: UnitNode, on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) {
        next.add(node.id);
        // 子は親に含まれるので、個別の選択は外しておく
        for (const id of descendants(node)) next.delete(id);
      } else {
        next.delete(node.id);
      }
      return next;
    });
  };
  const allOn = units.every((u) => selected.has(u.id));
  const selectedIds = useMemo(() => [...selected], [selected]);

  // 選び終えたら（少し待ってから）練習画面の中身を先に読んでおく。ボタンに触れたときも読む
  useEffect(() => {
    if (questionCount === 0) return;
    const id = window.setTimeout(() => prefetch(selectedIds), 700);
    return () => window.clearTimeout(id);
  }, [selectedIds, questionCount, prefetch]);

  // <form action> を使うと送信後にフォームが初期状態に戻り、チェックが外れてしまうので、選択状態から直接送る
  const submit = (action: (fd: FormData) => void, withName: boolean) => {
    const fd = new FormData();
    for (const id of selected) fd.append("unit", id);
    if (withName) fd.set("name", name);
    startTransition(() => action(fd));
  };

  return (
    <form
      className="space-y-4"
      data-testid="range-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (questionCount > 0) start(selectedIds);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          練習したい単元にチェックを入れてください。テスト範囲など、いくつかの単元をまとめて練習できます。
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelected(allOn ? new Set() : new Set(units.map((u) => u.id)))}
        >
          {allOn ? "選択をすべて外す" : "すべて選ぶ"}
        </Button>
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {flat.map(({ node, depth, ancestors }) => {
          const inherited = ancestors.some((a) => selected.has(a));
          const checked = covered.has(node.id);
          return (
            <li key={node.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3", depth > 0 && "bg-slate-50/60")}>
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3" style={{ paddingLeft: `${depth * 1.5}rem` }}>
                <input
                  type="checkbox"
                  value={node.id}
                  checked={checked}
                  disabled={inherited}
                  onChange={(e) => toggle(node, e.target.checked)}
                  className="size-4 shrink-0 accent-brand"
                />
                <span className={cn("font-semibold text-slate-900", depth > 0 && "font-normal text-slate-700")}>{node.name}</span>
                <span className="shrink-0 text-xs text-slate-500">{questionTotal(node.counts)}問</span>
              </label>
              <UnitStats counts={node.counts} />
            </li>
          );
        })}
      </ul>

      {saveState && <Alert tone={saveState.ok ? "success" : "error"}>{saveState.message}</Alert>}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur">
        <p className="text-sm text-slate-700" aria-live="polite">
          選んだ範囲：<span className="font-mono font-bold text-slate-900" data-testid="range-count">{questionCount}</span> 問
        </p>
        <Button
          type="submit"
          disabled={questionCount === 0 || starting}
          className="ml-auto"
          onPointerEnter={() => questionCount > 0 && prefetch(selectedIds)}
          onFocus={() => questionCount > 0 && prefetch(selectedIds)}
        >
          {starting ? "練習画面を開いています…" : "選んだ範囲で練習"}
        </Button>
        <details className="w-full sm:w-auto">
          <summary className="cursor-pointer text-sm text-slate-600 hover:text-slate-900">名前を付けて保存</summary>
          <div className="mt-2 flex gap-2">
            <label className="sr-only" htmlFor="range-name">範囲の名前</label>
            <input
              id="range-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit(saveAction, true);
                }
              }}
              maxLength={30}
              placeholder="例：1学期中間"
              className="h-8 w-40 rounded-lg border border-slate-300 px-2 text-sm"
            />
            <Button variant="secondary" size="sm" onClick={() => submit(saveAction, true)} disabled={questionCount === 0 || saving}>
              保存
            </Button>
          </div>
        </details>
      </div>
    </form>
  );
}

/** 卒業済み（定着済み）の割合・未学習の数・復習日が来た数（説明文は定着の対象外なので題数だけ） */
export function UnitStats({ counts }: { counts: UnitCounts }) {
  const pct = masteredPercent(counts);
  return (
    <span className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
      {counts.total > 0 && (
        <>
          <span className="flex items-center gap-1.5" title="卒業済み（定着済み）: 復習日にヒントなし・ミスなしで 2 回続けて答えた用語の割合">
            <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
              <span className="block h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
            </span>
            卒業 <span className="font-mono font-semibold text-slate-800 tabular-nums">{pct}%</span>
          </span>
          <span>
            未学習 <span className="font-mono font-semibold text-slate-800 tabular-nums">{unlearned(counts)}</span>語
          </span>
        </>
      )}
      {counts.explain > 0 && (
        <span title="お題を見て、模範解答を写して打つ問題">
          説明文 <span className="font-mono font-semibold text-slate-800 tabular-nums">{counts.explain}</span>題
        </span>
      )}
      {counts.due > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">復習 {counts.due}</span>}
    </span>
  );
}

type Flat = { node: UnitNode; depth: number; ancestors: string[] };

function flatten(nodes: UnitNode[], depth = 0, ancestors: string[] = []): Flat[] {
  return nodes.flatMap((n) => [{ node: n, depth, ancestors }, ...flatten(n.children, depth + 1, [...ancestors, n.id])]);
}

function descendants(node: UnitNode): string[] {
  return node.children.flatMap((c) => [c.id, ...descendants(c)]);
}
