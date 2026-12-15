"use client";

import { useActionState, useState, useTransition } from "react";
import { resetStudentPassword } from "@/app/(app)/classes/account-actions";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/components/ui/cn";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";
import { initialFormState } from "@/lib/auth/validation";
import { SUBJECTS, type SubjectCode } from "@/lib/subjects";
import { adminDeleteUser, createStaffAccount, refreshPublicCache, setRole, setSubjectEditors, type CreateStaffState } from "./actions";

export function CreateStaffForm({ disabled }: { disabled: boolean }) {
  const [state, action] = useActionState<CreateStaffState, FormData>(createStaffAccount, initialFormState);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}
      {state.created && (
        <Alert tone="success" title={state.message}>
          <span data-testid="staff-temp-password">
            ログイン: {state.created.email} ／ 仮パスワード: <span className="font-mono font-bold">{state.created.password}</span>
          </span>
          <br />
          この仮パスワードは今だけ表示されます。本人に伝えてください。
        </Alert>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="メールアドレス" name="email" type="email" autoComplete="off" defaultValue={state.values?.email} error={state.fieldErrors?.email} />
        <Field label="表示名" name="displayName" placeholder="例: 情報科 山田" defaultValue={state.values?.displayName} error={state.fieldErrors?.displayName} />
        <div className="space-y-1.5">
          <label htmlFor="staff-role" className="block text-sm font-semibold text-slate-700">
            ロール
          </label>
          <select id="staff-role" name="role" defaultValue="teacher" className="block h-11 rounded-lg border border-slate-300 bg-white px-3">
            <option value="teacher">教員</option>
            <option value="admin">管理者</option>
          </select>
        </div>
      </div>
      <SubmitButton disabled={disabled} pendingLabel="作成中…">
        アカウントを作成
      </SubmitButton>
    </form>
  );
}

export function UserRowActions({
  userId,
  name,
  role,
  isIssued,
  canAccount,
}: {
  userId: string;
  name: string;
  role: Role;
  isIssued: boolean;
  canAccount: boolean;
}) {
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (confirmText: string, fn: () => Promise<{ ok: boolean; message: string }>) => {
    if (!window.confirm(confirmText)) return;
    start(async () => {
      const r = await fn();
      setNotice({ ok: r.ok, text: r.message });
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select
        aria-label={`${name} のロール`}
        value={role}
        disabled={pending || isIssued}
        title={isIssued ? "ログインIDで発行した生徒アカウントは、生徒のままです" : undefined}
        onChange={(e) => {
          const next = e.target.value as Role;
          run(`${name} さんを「${ROLE_LABEL[next]}」にしますか？`, () => setRole(userId, next));
        }}
        className="h-8 rounded-md border border-slate-300 px-1.5 text-xs"
      >
        {(["student", "teacher", "admin"] as const).map((r) => (
          <option key={r} value={r}>
            {ROLE_LABEL[r]}
          </option>
        ))}
      </select>
      {canAccount && (
        <>
          <button
            type="button"
            disabled={pending}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
            onClick={() =>
              run(`${name} さんの仮パスワードを再発行しますか？`, async () => {
                const r = await resetStudentPassword(userId);
                return r.ok ? { ok: true, message: `新しい仮パスワード: ${r.password}` } : r;
              })
            }
          >
            パスワード再発行
          </button>
          <button
            type="button"
            disabled={pending}
            className="rounded-md border border-red-200 px-2 py-1 text-xs text-danger hover:bg-danger-soft"
            onClick={() => run(`${name} さんのアカウントと学習記録を削除しますか？元に戻せません。`, () => adminDeleteUser(userId))}
          >
            削除
          </button>
        </>
      )}
      {notice && (
        <p className={cn("w-full text-right text-xs", notice.ok ? "font-mono text-success" : "text-danger")} data-testid="admin-notice">
          {notice.text}
        </p>
      )}
    </div>
  );
}

/** 教科担当の設定（教員・管理者の行に出す） */
export function SubjectEditorsControl({
  userId,
  name,
  subjects,
}: {
  userId: string;
  name: string;
  subjects: readonly SubjectCode[];
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<Set<SubjectCode>>(new Set(subjects));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const label = subjects.length ? SUBJECTS.filter((s) => subjects.includes(s.code)).map((s) => s.name).join("・") : "なし";
  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-700" data-testid="subject-editors">{label}</span>
        <button
          type="button"
          className="rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100"
          onClick={() => setOpen(true)}
          aria-label={`${name} さんの担当教科を変更`}
        >
          変更
        </button>
        {notice && <span className={cn("text-xs", notice.ok ? "text-success" : "text-danger")}>{notice.text}</span>}
      </div>
    );
  }
  return (
    <form
      className="space-y-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setSubjectEditors(userId, [...value]);
          setNotice({ ok: r.ok, text: r.message });
          if (r.ok) setOpen(false);
        });
      }}
    >
      <fieldset className="flex flex-wrap gap-x-3 gap-y-1">
        <legend className="sr-only">{name} さんの担当教科</legend>
        {SUBJECTS.map((s) => (
          <label key={s.code} className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={value.has(s.code)}
              onChange={() =>
                setValue((v) => {
                  const n = new Set(v);
                  if (n.has(s.code)) n.delete(s.code);
                  else n.add(s.code);
                  return n;
                })
              }
            />
            {s.name}
          </label>
        ))}
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="rounded-md bg-brand px-2 py-0.5 text-xs font-semibold text-white">
          保存
        </button>
        <button type="button" className="rounded-md px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100" onClick={() => setOpen(false)}>
          やめる
        </button>
      </div>
      {notice && !notice.ok && <p className="text-xs text-danger">{notice.text}</p>}
    </form>
  );
}

/** 公開データのキャッシュを作り直す（seed.sql を直接流したあとに使う） */
export function RefreshCacheButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await refreshPublicCache();
            setMessage(res.message);
          })
        }
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {pending ? "更新しています…" : "公開データのキャッシュを更新"}
      </button>
      {message && (
        <p role="status" className="text-sm text-slate-700" data-testid="cache-refreshed">
          {message}
        </p>
      )}
    </div>
  );
}
