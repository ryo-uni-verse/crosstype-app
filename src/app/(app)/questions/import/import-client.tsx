"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { applyImport, previewImport, type ImportPreview } from "../actions";

type Group = { label: string; courses: Array<{ id: string; name: string }> };

const SHOW = 50;

export function ImportClient({ groups, initialCourse }: { groups: Group[]; initialCourse: string }) {
  const [courseId, setCourseId] = useState(initialCourse);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [suspendMissing, setSuspendMissing] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const courseName = groups.flatMap((g) => g.courses).find((c) => c.id === courseId)?.name ?? "";

  const reset = () => {
    setPreview(null);
    setSuspendMissing(false);
  };
  const check = () =>
    start(async () => {
      setResult(null);
      setPreview(await previewImport(courseId, csv));
    });
  const apply = () => {
    if (!preview) return;
    const n = preview.added.length + preview.changed.length + (suspendMissing ? preview.missing.length : 0);
    if (!window.confirm(`${courseName}に反映しますか？（${n} 問が変わります）`)) return;
    start(async () => {
      const r = await applyImport(courseId, csv, suspendMissing);
      setResult({ ok: r.ok, text: r.message });
      if (r.ok) {
        reset();
        setCsv("");
        setFileName(null);
      }
    });
  };
  const nothing = preview && preview.added.length + preview.changed.length + (suspendMissing ? preview.missing.length : 0) === 0;

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="import-course" className="block text-sm font-semibold text-slate-800">
              1. 科目
            </label>
            <select
              id="import-course"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                reset();
              }}
              className="mt-1 h-10 rounded-lg border border-slate-300 px-2 text-sm"
            >
              {groups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <a className={buttonClass("ghost", "sm")} href={`/questions/export?course=${courseId}&template=1`}>
            ひな形をダウンロード
          </a>
          <a className={buttonClass("ghost", "sm")} href={`/questions/export?course=${courseId}`}>
            今の問題を CSV で書き出す
          </a>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-800">2. CSV ファイル（UTF-8。Excel では「CSV UTF-8」で保存）</p>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV ファイルを選ぶ"
            className="mt-1 block text-sm"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setFileName(f.name);
              setCsv(await f.text());
              reset();
            }}
          />
          <details className="mt-2">
            <summary className="cursor-pointer text-xs text-slate-600">CSV を貼り付ける</summary>
            <textarea
              value={csv}
              onChange={(e) => {
                setCsv(e.target.value);
                setFileName(null);
                reset();
              }}
              rows={6}
              aria-label="CSV の内容"
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono text-xs"
              placeholder="キー,単元,形式,問題,読み,入力,ヒント,解説,難易度,作成,出典,追加情報"
            />
          </details>
          {fileName && <p className="mt-1 text-xs text-slate-600">{fileName}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={check} disabled={pending || !csv.trim()}>
            3. 検証して差分を見る
          </Button>
          <p className="text-xs text-slate-600">この時点ではまだ何も変わりません。</p>
        </div>
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-slate-600">
          <li>キーが空の行は新しい問題として追加します。書き出した CSV のキーを残すと、その問題の修正になります。</li>
          <li>追加・変更した問題は「確認待ち」になり、「確認」で公開するまで生徒には出題されません。</li>
          <li>化学式は半角英数字で書きます（例: H2O、CO2、SO4^2-）。</li>
          <li>教科書の本文や問題をそのまま写さないでください。参考にした資料は「出典」に書けます。</li>
        </ul>
      </section>

      {result && (
        <Alert tone={result.ok ? "success" : "error"} title={result.ok ? "反映しました" : "反映できませんでした"}>
          {result.text}
        </Alert>
      )}

      {preview && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="preview-title" data-testid="import-preview">
          <h2 id="preview-title" className="font-bold text-slate-900">
            差分（{courseName}）
          </h2>
          {preview.message && <Alert tone="error">{preview.message}</Alert>}
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Count label="追加" n={preview.added.length} testId="diff-added" />
            <Count label="変更" n={preview.changed.length} testId="diff-changed" />
            <Count label="変化なし" n={preview.unchanged} />
            <Count label="CSV に無い" n={preview.missing.length} />
            <Count label="エラー" n={preview.errors.length} danger testId="diff-errors" />
          </dl>

          {preview.errors.length > 0 && (
            <IssueList title={`エラー（${preview.errors.length} 件）: 直してからもう一度検証してください`} issues={preview.errors} tone="error" />
          )}
          {preview.warnings.length > 0 && <IssueList title={`注意（${preview.warnings.length} 件）`} issues={preview.warnings} tone="warn" />}

          {preview.added.length > 0 && (
            <details open={preview.added.length <= 10}>
              <summary className="cursor-pointer text-sm font-semibold text-slate-800">追加する問題（{preview.added.length}）</summary>
              <table className="mt-2 w-full text-sm">
                <thead className="text-xs text-slate-600">
                  <tr>
                    <th className="py-1 text-left">行</th>
                    <th className="py-1 text-left">単元</th>
                    <th className="py-1 text-left">形式</th>
                    <th className="py-1 text-left">問題</th>
                    <th className="py-1 text-left">作成</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.added.slice(0, SHOW).map((a) => (
                    <tr key={a.line}>
                      <td className="py-1 tabular-nums text-slate-600">{a.line}</td>
                      <td className="py-1">{a.unit}</td>
                      <td className="py-1">{a.kind}</td>
                      <td className="py-1 font-semibold">{a.display}</td>
                      <td className="py-1">{a.origin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.added.length > SHOW && <p className="text-xs text-slate-600">ほか {preview.added.length - SHOW} 問</p>}
            </details>
          )}

          {preview.changed.length > 0 && (
            <details open={preview.changed.length <= 10}>
              <summary className="cursor-pointer text-sm font-semibold text-slate-800">変更する問題（{preview.changed.length}）</summary>
              <ul className="mt-2 space-y-2">
                {preview.changed.slice(0, SHOW).map((c) => (
                  <li key={c.line} className="rounded-lg border border-slate-200 p-2 text-sm">
                    <p className="font-semibold">
                      <span className="mr-2 text-xs tabular-nums text-slate-600">{c.line} 行目</span>
                      {c.display}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-xs">
                      {c.fields.map((f) => (
                        <li key={f.field}>
                          <span className="font-semibold text-slate-700">{f.field}:</span>{" "}
                          <del className="text-slate-600">{f.before || "（空）"}</del> → <ins className="font-semibold text-slate-900 no-underline">{f.after || "（空）"}</ins>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              {preview.changed.length > SHOW && <p className="text-xs text-slate-600">ほか {preview.changed.length - SHOW} 問</p>}
            </details>
          )}

          {preview.missing.length > 0 && (
            <div className="rounded-lg border border-slate-200 p-3">
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={suspendMissing} onChange={(e) => setSuspendMissing(e.target.checked)} className="mt-1" />
                <span>
                  CSV に無い {preview.missing.length} 問を<strong>停止</strong>にする（生徒に出題しなくなります。成績は残り、「確認」から公開し直せます）
                </span>
              </label>
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-slate-600">対象の問題</summary>
                <p className="mt-1 text-xs text-slate-700">
                  {preview.missing.slice(0, 100).map((m) => m.display).join("、")}
                  {preview.missing.length > 100 && ` ほか ${preview.missing.length - 100} 問`}
                </p>
              </details>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <Button type="button" onClick={apply} disabled={pending || !preview.ok || !!nothing}>
              4. 反映する
            </Button>
            {!preview.ok && <p className="text-sm text-danger">エラーがあるので反映できません。</p>}
            {preview.ok && nothing && <p className="text-sm text-slate-600">変わる問題はありません。</p>}
          </div>
        </section>
      )}
    </div>
  );
}

function Count({ label, n, danger, testId }: { label: string; n: number; danger?: boolean; testId?: string }) {
  return (
    <div className={cn("rounded-lg border p-3", danger && n > 0 ? "border-red-200 bg-danger-soft" : "border-slate-200")}>
      <dt className="text-xs font-semibold text-slate-600">{label}</dt>
      <dd className={cn("text-xl font-bold tabular-nums", danger && n > 0 ? "text-danger" : "text-slate-900")} data-testid={testId}>
        {n}
      </dd>
    </div>
  );
}

function IssueList({ title, issues, tone }: { title: string; issues: Array<{ line: number; message: string }>; tone: "error" | "warn" }) {
  return (
    <details open={tone === "error"} className={cn("rounded-lg border p-3", tone === "error" ? "border-red-200 bg-danger-soft" : "border-amber-200 bg-amber-50")}>
      <summary className={cn("cursor-pointer text-sm font-semibold", tone === "error" ? "text-danger" : "text-amber-900")}>{title}</summary>
      <ul className="mt-2 max-h-72 space-y-0.5 overflow-y-auto text-xs text-slate-800">
        {issues.map((i, k) => (
          <li key={k}>
            <span className="mr-2 tabular-nums text-slate-600">{i.line} 行目</span>
            {i.message}
          </li>
        ))}
      </ul>
    </details>
  );
}
