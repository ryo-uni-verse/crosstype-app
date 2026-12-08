"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";
import { updateProfile } from "./actions";

export function ProfileForm({ displayName, showInRanking }: { displayName: string; showInRanking: boolean }) {
  const [state, formAction] = useActionState(updateProfile, initialFormState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && <Alert tone="success">{state.message}</Alert>}
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}

      <Field
        label="表示名"
        name="displayName"
        required
        maxLength={30}
        defaultValue={state.values?.displayName ?? displayName}
        error={state.fieldErrors?.displayName}
        hint="ランキングやクラスの一覧に表示されます（30文字以内）。"
      />

      <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
        <input
          type="checkbox"
          name="showInRanking"
          defaultChecked={showInRanking}
          className="mt-1 size-4 accent-brand"
        />
        <span>
          <span className="block text-sm font-semibold text-slate-800">ランキングに表示する</span>
          <span className="block text-xs text-slate-500">オフにすると、他の人のランキングにあなたの記録が表示されません。</span>
        </span>
      </label>

      <SubmitButton pendingLabel="保存中…">保存する</SubmitButton>
    </form>
  );
}
