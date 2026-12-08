"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { SUBJECTS } from "@/lib/subjects";
import { createSet } from "./actions";

export function CreateSetForm() {
  const [state, action] = useActionState(createSet, {});
  return (
    <form action={action} className="space-y-3" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="タイトル" name="title" placeholder="例: 2学期期末 古文単語" maxLength={100} required />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="new-subject" className="block text-sm font-semibold text-slate-700">
            教科
          </label>
          <select
            id="new-subject"
            name="subject"
            defaultValue="info"
            className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-base"
          >
            {SUBJECTS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton pendingLabel="作成中…">作成して編集</SubmitButton>
      </div>
    </form>
  );
}
