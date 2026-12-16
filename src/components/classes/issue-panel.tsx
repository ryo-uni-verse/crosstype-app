"use client";

import { useActionState } from "react";
import { issueStudents, setLoginPrefix, type IssueState, type IssuedAccount } from "@/app/(app)/classes/account-actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { toCsv } from "@/lib/csv";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** 配布用の一覧を新しいウィンドウで開いて印刷する（ログインID・仮パスワードを 1 人 1 枚の切り取り線つきで） */
function printSlips(className: string, accounts: IssuedAccount[], loginUrl: string) {
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) return;
  const slips = accounts
    .map(
      (a) => `<div class="slip"><p class="cls">${escapeHtml(className)}</p>
<p>ログインID <b>${escapeHtml(a.loginId)}</b></p><p>仮パスワード <b>${escapeHtml(a.password)}</b></p>
<p class="note">${escapeHtml(loginUrl)} を開いてログインし、パスワードとニックネームを設定してください。</p></div>`,
    )
    .join("");
  w.document.write(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>CrossType アカウント配布票</title>
<style>body{font-family:sans-serif;margin:16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:0}
.slip{border:1px dashed #94a3b8;padding:12px 14px;break-inside:avoid}.slip p{margin:4px 0}.slip b{font-family:monospace;font-size:18px;letter-spacing:1px}
.cls{font-size:12px;color:#475569}.note{font-size:11px;color:#475569}</style></head>
<body><div class="grid">${slips}</div><script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

function downloadCsv(className: string, accounts: IssuedAccount[]) {
  const csv = toCsv(["クラス", "ログインID", "仮パスワード"], accounts.map((a) => [className, a.loginId, a.password]));
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `crosstype-accounts-${accounts[0].loginId}.csv` });
  link.click();
  URL.revokeObjectURL(url);
}

/** 教員: ログインIDの頭の設定と、生徒アカウントの一括発行 */
export function IssuePanel({ classId, prefix, enabled }: { classId: string; prefix: string | null; enabled: boolean }) {
  const [prefixState, prefixAction] = useActionState(setLoginPrefix.bind(null, classId), initialFormState);
  const [issueState, issueAction] = useActionState<IssueState, FormData>(issueStudents.bind(null, classId), initialFormState);
  const issued = issueState.issued ?? [];

  if (!enabled) {
    return (
      <Alert tone="info">
        生徒アカウントを発行するには、サーバーの環境変数 SUPABASE_SECRET_KEY の設定が必要です（README の「セットアップ」を参照）。
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <form action={prefixAction} className="flex flex-wrap items-end gap-3" noValidate>
        <div className="w-56">
          <Field
            label="ログインIDの頭"
            name="prefix"
            placeholder="例: 26-1a"
            defaultValue={prefixState.values?.prefix ?? prefix ?? ""}
            hint="年度-クラス（半角英数字とハイフン）"
            error={prefixState.fieldErrors?.prefix}
            autoCapitalize="none"
          />
        </div>
        <SubmitButton variant="secondary" pendingLabel="保存中…" className="mb-6">
          {prefix ? "変更" : "設定"}
        </SubmitButton>
        {prefixState.status === "success" && <p className="mb-7 text-sm text-success">{prefixState.message}</p>}
      </form>

      {prefix && (
        <form action={issueAction} className="flex flex-wrap items-end gap-3" noValidate>
          <div className="w-56">
            <Field
              label="発行する出席番号"
              name="numbers"
              placeholder="例: 1-40"
              defaultValue={issueState.values?.numbers}
              hint={`ID は ${prefix}-01 のようになります（一度に 60 人まで）。出席番号は ID の番号で自動で入ります`}
              error={issueState.fieldErrors?.numbers}
            />
          </div>
          <SubmitButton pendingLabel="発行中…" className="mb-6">
            アカウントを発行
          </SubmitButton>
        </form>
      )}

      {issueState.status === "error" && issueState.message && <Alert tone="error">{issueState.message}</Alert>}
      {issued.length > 0 && (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4" data-testid="issued-accounts">
          <p className="text-sm font-semibold text-amber-900">
            {issueState.message} 仮パスワードはこの画面でしか表示されません。印刷または保存してから閉じてください。
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => printSlips(issueState.className ?? "", issued, `${window.location.origin}/login`)}>
              配布票を印刷
            </Button>
            <Button size="sm" variant="secondary" onClick={() => downloadCsv(issueState.className ?? "", issued)}>
              CSV で保存
            </Button>
          </div>
          <div className="max-h-64 overflow-auto rounded border border-amber-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-3 py-1.5 text-left">ログインID</th>
                  <th className="px-3 py-1.5 text-left">仮パスワード</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {issued.map((a) => (
                  <tr key={a.loginId} data-testid="issued-row">
                    <td className="px-3 py-1">{a.loginId}</td>
                    <td className="px-3 py-1">{a.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(issueState.skipped?.length ?? 0) > 0 && (
            <p className="text-xs text-slate-600">発行済みのため飛ばした ID: {issueState.skipped!.join(", ")}</p>
          )}
        </div>
      )}
    </div>
  );
}
