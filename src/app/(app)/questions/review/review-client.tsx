"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { ReviewItem } from "@/lib/data/official-questions";
import { KIND_LABEL, ORIGIN_LABEL, STATUS_LABEL } from "@/lib/questions/kinds";
import { getSubject } from "@/lib/subjects";
import { reviewQuestions } from "../actions";

type Action = "publish" | "reject" | "suspend";

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

/**
 * 確認の画面。キーボードだけで進められる:
 *   J / ↓ 次 ・ K / ↑ 前 ・ P 公開 ・ R 差し戻し（理由を書いて Enter）・ S 停止 ・ X 選ぶ
 */
export function ReviewClient({
  items: initial,
  scope,
  remaining = 0,
}: {
  items: ReviewItem[];
  scope: "review" | "unreviewed" | "draft";
  /** 表示しきれていない残りの問題の数（確認し終えたら続きを読み込める。Step 3-0） */
  remaining?: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const current = items[Math.min(index, items.length - 1)];
  const canReject = scope !== "draft";

  const run = useCallback(
    (ids: string[], action: Action, reason?: string) => {
      if (ids.length === 0 || pending) return;
      start(async () => {
        const r = await reviewQuestions(ids, action, reason);
        setMessage({ ok: r.ok, text: r.message });
        if (!r.ok) return;
        const done = new Set(ids);
        const rest = items.filter((x) => !done.has(x.id));
        setItems(rest);
        setIndex((i) => Math.min(i, Math.max(0, rest.length - 1)));
        setSelected((s) => new Set([...s].filter((id) => !done.has(id))));
        setRejecting(false);
        setNote("");
      });
    },
    [pending, items],
  );

  useEffect(() => {
    if (rejecting) noteRef.current?.focus();
  }, [rejecting]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || !current) return;
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "ArrowDown") setIndex((i) => Math.min(i + 1, items.length - 1));
      else if (k === "k" || e.key === "ArrowUp") setIndex((i) => Math.max(i - 1, 0));
      else if (k === "p") run([current.id], "publish");
      else if (k === "s") run([current.id], "suspend");
      else if (k === "r" && canReject) setRejecting(true);
      else if (k === "x")
        setSelected((s) => {
          const n = new Set(s);
          if (n.has(current.id)) n.delete(current.id);
          else n.add(current.id);
          return n;
        });
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    // キー操作を受け付けられるようになったことを示す（e2e が待つ目印）
    cardRef.current?.setAttribute("data-keys", "on");
    return () => window.removeEventListener("keydown", onKey);
  }, [current, items.length, run, canReject]);

  if (items.length === 0) {
    return (
      <div className="space-y-3">
        {message && <Alert tone={message.ok ? "success" : "error"}>{message.text}</Alert>}
        {remaining > 0 ? (
          <Alert tone="info" title="表示していた問題は確認し終えました">
            <p>この条件の問題は、まだ {remaining} 問ほどあります。</p>
            <Button type="button" size="sm" className="mt-2" disabled={pending} onClick={() => start(() => router.refresh())} data-testid="review-more">
              続きの問題を表示
            </Button>
          </Alert>
        ) : (
          <Alert tone="success" title="この条件の問題はありません">
            確認する問題はすべて終わりました。
          </Alert>
        )}
      </div>
    );
  }

  const subject = getSubject(current.subject);
  const allSelected = selected.size === items.length;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-3">
        <div aria-live="polite" className="min-h-0">
          {message && <Alert tone={message.ok ? "success" : "error"}>{message.text}</Alert>}
        </div>
        <article
          ref={cardRef}
          className="rounded-xl border border-slate-200 bg-white p-5"
          aria-labelledby="review-current"
          data-testid="review-current"
        >
          <header className="flex flex-wrap items-center gap-2 text-xs">
            <span className={cn("font-bold", subject.textClass)}>{subject.name}</span>
            <span className="text-slate-600">{current.unit ?? "単元なし"}</span>
            <span className="rounded bg-slate-100 px-1.5 font-semibold text-slate-700">{KIND_LABEL[current.kind]}</span>
            <span className="rounded bg-slate-100 px-1.5 font-semibold text-slate-700">作成: {ORIGIN_LABEL[current.origin]}</span>
            <span className="rounded bg-amber-100 px-1.5 font-semibold text-amber-800">{STATUS_LABEL[current.status]}</span>
            <span className="ml-auto tabular-nums text-slate-600">
              {Math.min(index, items.length - 1) + 1} / {items.length}
            </span>
          </header>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-xs font-semibold text-slate-600">お題（ヒント）</dt>
              <dd className="mt-0.5 text-slate-900">{current.prompt_hint ?? <span className="text-danger">なし</span>}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-600">答え（打つ文字）</dt>
              <dd
                id="review-current"
                className={cn("mt-0.5 text-2xl font-bold text-slate-900", current.input_type !== "romaji" && "font-mono")}
              >
                <span className="whitespace-pre-wrap">{current.display_text}</span>
              </dd>
              {current.reading_kana && <dd className="text-sm text-slate-600">{current.reading_kana}</dd>}
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-600">解説</dt>
              <dd className="mt-0.5 text-sm text-slate-800">{current.explanation ?? "—"}</dd>
            </div>
            {current.source && (
              <div>
                <dt className="text-xs font-semibold text-slate-600">出典</dt>
                <dd className="mt-0.5 text-sm text-slate-800">{current.source}</dd>
              </div>
            )}
            {current.extra !== null && typeof current.extra === "object" && Object.keys(current.extra).length > 0 && (
              <div>
                <dt className="text-xs font-semibold text-slate-600">追加情報</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-800">{JSON.stringify(current.extra)}</dd>
              </div>
            )}
            {current.reviewNote && (
              <div>
                <dt className="text-xs font-semibold text-slate-600">差し戻しの理由</dt>
                <dd className="mt-0.5 text-sm text-danger">{current.reviewNote}</dd>
              </div>
            )}
            <div>
              <dt className="sr-only">キー</dt>
              <dd className="font-mono text-[11px] text-slate-500">{current.key}</dd>
            </div>
          </dl>

          {rejecting ? (
            <form
              className="mt-5 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                run([current.id], "reject", note);
              }}
            >
              <label htmlFor="reject-note" className="text-sm font-semibold text-slate-800">
                差し戻す理由（作った人へのメモ）
              </label>
              <textarea
                id="reject-note"
                ref={noteRef}
                value={note}
                maxLength={500}
                rows={2}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setRejecting(false);
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (note.trim()) run([current.id], "reject", note);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 p-2 text-sm"
                placeholder="例: ヒントの説明が教科書の定義と違う"
              />
              <div className="flex gap-2">
                <Button type="submit" variant="danger" size="sm" disabled={pending || !note.trim()}>
                  差し戻す（Enter）
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setRejecting(false)}>
                  やめる（Esc）
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2">
              <Button type="button" size="sm" disabled={pending} onClick={() => run([current.id], "publish")}>
                {scope === "unreviewed" ? "確認済みにする" : "公開する"}（P）
              </Button>
              {canReject && (
                <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => setRejecting(true)}>
                  差し戻す（R）
                </Button>
              )}
              <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => run([current.id], "suspend")}>
                停止する（S）
              </Button>
              <span className="ml-auto flex gap-2">
                <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
                  ← 前（K）
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={index >= items.length - 1}
                  onClick={() => setIndex((i) => i + 1)}
                >
                  次（J）→
                </Button>
              </span>
            </div>
          )}
        </article>
        <p className="text-xs text-slate-600">
          キーボード: J / ↓ 次 ・ K / ↑ 前 ・ P 公開 ・ {canReject && "R 差し戻し ・ "}S 停止 ・ X 一覧で選ぶ
          {scope === "unreviewed" && "。差し戻すと生徒には出題されなくなります"}
        </p>
      </div>

      <aside className="rounded-xl border border-slate-200 bg-white" aria-label="問題の一覧">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(items.map((x) => x.id)))}
            />
            すべて選ぶ
          </label>
          <span className="text-xs text-slate-600 tabular-nums">{selected.size} 問を選択</span>
          <div className="flex w-full gap-2">
            <Button
              type="button"
              size="sm"
              disabled={pending || selected.size === 0}
              onClick={() => {
                if (window.confirm(`選んだ ${selected.size} 問を公開しますか？`)) run([...selected], "publish");
              }}
            >
              選んだ問題を公開
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending || selected.size === 0}
              onClick={() => {
                if (window.confirm(`選んだ ${selected.size} 問を停止しますか？`)) run([...selected], "suspend");
              }}
            >
              停止
            </Button>
          </div>
        </div>
        <ul className="max-h-[36rem] divide-y divide-slate-100 overflow-y-auto" data-testid="review-list">
          {items.map((q, i) => (
            <li key={q.id} className={cn("flex items-start gap-2 px-3 py-2", i === index && "bg-brand-soft")}>
              <input
                type="checkbox"
                aria-label={`${q.display_text} を選ぶ`}
                checked={selected.has(q.id)}
                onChange={() =>
                  setSelected((s) => {
                    const n = new Set(s);
                    if (n.has(q.id)) n.delete(q.id);
                    else n.add(q.id);
                    return n;
                  })
                }
                className="mt-1"
              />
              <button type="button" onClick={() => setIndex(i)} className="min-w-0 flex-1 text-left" aria-current={i === index}>
                <span className="block truncate text-sm font-semibold text-slate-800">{q.display_text}</span>
                <span className="block truncate text-xs text-slate-600">
                  {q.unit ?? "単元なし"}・{KIND_LABEL[q.kind]}・{ORIGIN_LABEL[q.origin]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
