"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { deleteSet, saveSet } from "@/app/(app)/sets/actions";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { EditableSet } from "@/lib/data/my-sets";
import { importFile } from "@/lib/sets/io";
import {
  difficultyOf,
  emptyDraft,
  INPUT_TYPE_LABEL,
  INPUT_TYPES,
  MAX_QUESTIONS,
  validateDraft,
  type QuestionDraft,
} from "@/lib/sets/question";
import { SUBJECTS, type SubjectCode } from "@/lib/subjects";

type Meta = { title: string; subject: SubjectCode; description: string; isPublic: boolean; isPool: boolean };
type Message = { tone: "success" | "error" | "info"; text: string; details?: string[] };

const inputClass =
  "block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

/** 検証結果を問題ごとにキャッシュ（変更していない行は再検証しない） */
const validationCache = new WeakMap<QuestionDraft, string | null>();
function validate(q: QuestionDraft): string | null {
  if (!validationCache.has(q)) validationCache.set(q, validateDraft(q));
  return validationCache.get(q)!;
}

/** 問題集の編集（設定・問題・インポート・エクスポート・削除） */
export function SetEditor({ set, isTeacher }: { set: EditableSet; isTeacher: boolean }) {
  const [meta, setMeta] = useState<Meta>({
    title: set.title,
    subject: set.subject,
    description: set.description,
    isPublic: set.isPublic,
    isPool: set.isPool,
  });
  const [drafts, setDrafts] = useState<QuestionDraft[]>(set.questions);
  const [version, setVersion] = useState(set.updatedAt);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<number, string>>({});
  const [importMode, setImportMode] = useState<"append" | "replace">("append");
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  // 保存後にサーバーから新しい内容（新しい問題の ID など）が届いたら取り込む
  if (set.updatedAt !== version) {
    setVersion(set.updatedAt);
    setDrafts(set.questions);
    setDirty(false);
  }

  const errors = useMemo(() => drafts.map(validate), [drafts]);
  const errorCount = errors.filter(Boolean).length;

  const update = (fn: (d: QuestionDraft[]) => QuestionDraft[]) => {
    setDrafts(fn);
    setDirty(true);
    setServerErrors({});
  };
  const patch = (i: number, p: Partial<QuestionDraft>) => update((d) => d.map((q, j) => (j === i ? { ...q, ...p } : q)));
  const move = (i: number, delta: number) =>
    update((d) => {
      const j = i + delta;
      if (j < 0 || j >= d.length) return d;
      const next = [...d];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const setMetaField = <K extends keyof Meta>(k: K, v: Meta[K]) => {
    setMeta((m) => ({ ...m, [k]: v }));
    setDirty(true);
  };

  const onImport = async (file: File) => {
    const text = await file.text();
    const result = importFile(file.name, text);
    if (result.drafts.length === 0) {
      setMessage({ tone: "error", text: "読み込める問題がありませんでした。", details: result.errors });
      return;
    }
    const base = importMode === "replace" ? [] : drafts;
    const room = MAX_QUESTIONS - base.length;
    const added = result.drafts.slice(0, Math.max(0, room));
    update(() => [...base, ...added]);
    const notes = [...result.errors];
    if (added.length < result.drafts.length) notes.push(`上限 ${MAX_QUESTIONS} 問を超える ${result.drafts.length - added.length} 問は追加しませんでした`);
    setMessage({
      tone: notes.length ? "info" : "success",
      text: `${file.name} から ${added.length} 問を${importMode === "replace" ? "読み込みました（置き換え）" : "追加しました"}。確認して「保存」を押してください。`,
      details: notes,
    });
  };

  const onSave = () => {
    if (errorCount > 0) {
      setMessage({ tone: "error", text: `${errorCount} 問に直すところがあります（赤枠の問題）。` });
      return;
    }
    startTransition(async () => {
      const res = await saveSet(set.id, meta, drafts);
      if (res.ok) {
        setMessage({ tone: "success", text: res.message });
        setDirty(false);
      } else {
        setServerErrors(res.rowErrors ?? {});
        setMessage({ tone: "error", text: res.message });
      }
    });
  };

  return (
    <div className="space-y-4 pb-24">
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h1 className="text-lg font-bold text-slate-900">問題集の設定</h1>
        {set.isOfficial && (
          <Alert tone="info" className="mt-2">
            公式問題集を管理者として編集しています。変更はすべての利用者に反映されます。
            なお <code>supabase/seed.sql</code> を実行し直すと、初期データの内容に戻ります（JSON で書き出して保存しておくと安全です）。
          </Alert>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="space-y-1 text-sm font-semibold text-slate-700">
            タイトル
            <input
              className={inputClass}
              value={meta.title}
              maxLength={100}
              onChange={(e) => setMetaField("title", e.target.value)}
              aria-label="タイトル"
            />
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">
            教科
            <select
              className={inputClass}
              value={meta.subject}
              onChange={(e) => setMetaField("subject", e.target.value as SubjectCode)}
              aria-label="教科"
            >
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="mt-3 block space-y-1 text-sm font-semibold text-slate-700">
          説明
          <textarea
            className={inputClass}
            rows={2}
            maxLength={500}
            value={meta.description}
            onChange={(e) => setMetaField("description", e.target.value)}
            aria-label="説明"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className={cn("flex items-center gap-2", meta.isPool && "text-slate-500")}>
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={meta.isPublic && !meta.isPool}
              disabled={meta.isPool}
              onChange={(e) => setMetaField("isPublic", e.target.checked)}
            />
            公開する（ほかの人も「プレイ」から使えます）
          </label>
          {isTeacher && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-brand"
                checked={meta.isPool}
                onChange={(e) => setMetaField("isPool", e.target.checked)}
              />
              評価テスト用プールにする（生徒には見えず、評価テストの出題に使われます）
            </label>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            問題（{drafts.length} / {MAX_QUESTIONS}）
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="インポートの方法"
              className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as "append" | "replace")}
            >
              <option value="append">末尾に追加</option>
              <option value="replace">すべて置き換え</option>
            </select>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              CSV / JSON を読み込む
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              data-testid="import-file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImport(f);
                e.target.value = "";
              }}
            />
            <a href={`/sets/${set.id}/export?format=csv`} className={buttonClass("ghost", "sm")} download>
              CSV で書き出す
            </a>
            <a href={`/sets/${set.id}/export?format=json`} className={buttonClass("ghost", "sm")} download>
              JSON で書き出す
            </a>
          </div>
        </div>
        <details className="mt-2 text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold">ファイルの形式</summary>
          <p className="mt-1">
            CSV は 1 行目に見出し <code>display_text,reading_kana,input_type,prompt_hint,explanation,difficulty,unit</code>
            （日本語の「問題,読み,入力種別,ヒント,解説,難易度」も可）。入力種別は romaji / english / code（かな / 英字 / コード）、
            空欄なら読みがあれば かな。難易度は 1〜5、空欄なら長さから自動。JSON はシードと同じ形
            <code>{"{ title, subject, questions: [{ display, reading, inputType, hint, explanation, difficulty, unit }] }"}</code>。
            書き出したファイルはそのまま読み込めます。
          </p>
        </details>

        {drafts.length === 0 && (
          <p className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            まだ問題がありません。「問題を追加」か、ファイルの読み込みで追加してください。
          </p>
        )}

        <ol className="mt-4 space-y-3" data-testid="question-list">
          {drafts.map((q, i) => {
            const err = serverErrors[i] ?? errors[i];
            return (
              <li
                key={i}
                className={cn("rounded-lg border p-3", err ? "border-danger bg-danger-soft/40" : "border-slate-200")}
                data-testid="question-row"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-8 font-mono text-sm font-bold text-slate-500">{i + 1}</span>
                  <select
                    aria-label={`${i + 1} 問目の入力種別`}
                    className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm"
                    value={q.input_type}
                    onChange={(e) => patch(i, { input_type: e.target.value as QuestionDraft["input_type"] })}
                  >
                    {INPUT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {INPUT_TYPE_LABEL[t]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${i + 1} 問目の難易度`}
                    className="h-8 rounded-md border border-slate-300 bg-white px-2 text-sm"
                    value={q.difficulty ?? ""}
                    onChange={(e) => patch(i, { difficulty: e.target.value ? Number(e.target.value) : null })}
                  >
                    <option value="">難易度: 自動（{difficultyOf(q)}）</option>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <option key={d} value={d}>
                        難易度 {d}
                      </option>
                    ))}
                  </select>
                  <span className="flex-1" />
                  <Button variant="ghost" size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${i + 1} 問目を上へ`}>
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => move(i, 1)}
                    disabled={i === drafts.length - 1}
                    aria-label={`${i + 1} 問目を下へ`}
                  >
                    ↓
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => update((d) => d.filter((_, j) => j !== i))} aria-label={`${i + 1} 問目を削除`}>
                    削除
                  </Button>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="space-y-0.5 text-xs font-semibold text-slate-600">
                    問題（表示）
                    {q.input_type === "code" ? (
                      <textarea
                        className={cn(inputClass, "font-mono")}
                        rows={3}
                        value={q.display_text}
                        onChange={(e) => patch(i, { display_text: e.target.value })}
                        aria-label={`${i + 1} 問目の問題`}
                      />
                    ) : (
                      <input
                        className={inputClass}
                        value={q.display_text}
                        onChange={(e) => patch(i, { display_text: e.target.value })}
                        aria-label={`${i + 1} 問目の問題`}
                      />
                    )}
                  </label>
                  {q.input_type === "romaji" ? (
                    <label className="space-y-0.5 text-xs font-semibold text-slate-600">
                      読み（ひらがな。これを打ちます）
                      <input
                        className={inputClass}
                        value={q.reading_kana}
                        onChange={(e) => patch(i, { reading_kana: e.target.value })}
                        aria-label={`${i + 1} 問目の読み`}
                      />
                    </label>
                  ) : (
                    <p className="self-end pb-2 text-xs text-slate-500">英字・コードは表示した文字をそのまま打ちます。</p>
                  )}
                  <label className="space-y-0.5 text-xs font-semibold text-slate-600">
                    ヒント・定義（クイズ形式で表示）
                    <input
                      className={inputClass}
                      value={q.prompt_hint}
                      onChange={(e) => patch(i, { prompt_hint: e.target.value })}
                      aria-label={`${i + 1} 問目のヒント`}
                    />
                  </label>
                  <label className="space-y-0.5 text-xs font-semibold text-slate-600">
                    解説（学習形式で表示）
                    <input
                      className={inputClass}
                      value={q.explanation}
                      onChange={(e) => patch(i, { explanation: e.target.value })}
                      aria-label={`${i + 1} 問目の解説`}
                    />
                  </label>
                  <label className="space-y-0.5 text-xs font-semibold text-slate-600">
                    単元（例: 情報I &gt; データの活用。単元で絞り込んで練習できます）
                    <input
                      className={inputClass}
                      value={q.unit}
                      maxLength={60}
                      onChange={(e) => patch(i, { unit: e.target.value })}
                      aria-label={`${i + 1} 問目の単元`}
                    />
                  </label>
                </div>
                {err && (
                  <p className="mt-1.5 text-xs font-semibold text-danger" role="alert">
                    {err}
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-3 flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={drafts.length >= MAX_QUESTIONS}
            onClick={() => update((d) => [...d, emptyDraft(d.at(-1)?.input_type ?? (meta.subject === "english" ? "english" : "romaji"))])}
          >
            ＋ 問題を追加
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-red-200 bg-white p-5">
        <h2 className="text-sm font-bold text-danger">問題集を削除</h2>
        <p className="mt-1 text-xs text-slate-600">問題と、問題ごとの成績も削除されます。元に戻せません。</p>
        <form
          action={deleteSet.bind(null, set.id)}
          onSubmit={(e) => {
            if (!window.confirm(`「${set.title}」を削除しますか？`)) e.preventDefault();
          }}
          className="mt-2"
        >
          <Button type="submit" variant="danger" size="sm">
            削除する
          </Button>
        </form>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1 text-sm" aria-live="polite">
            {message ? (
              <Alert tone={message.tone} className="py-1.5">
                {message.text}
                {message.details && message.details.length > 0 && (
                  <ul className="mt-1 list-disc pl-4 text-xs">
                    {message.details.slice(0, 5).map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                    {message.details.length > 5 && <li>ほか {message.details.length - 5} 件</li>}
                  </ul>
                )}
              </Alert>
            ) : dirty ? (
              <span className="text-slate-600">未保存の変更があります。</span>
            ) : (
              <span className="text-slate-500">保存済み</span>
            )}
          </div>
          {errorCount > 0 && <span className="text-xs font-semibold text-danger">要修正 {errorCount} 問</span>}
          <Button onClick={onSave} disabled={pending || !meta.title.trim()} data-testid="save-set">
            {pending ? "保存中…" : "保存"}
          </Button>
        </div>
      </div>
    </div>
  );
}
