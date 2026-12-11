"use client";

import { useActionState } from "react";
import { withdraw } from "@/app/(account)/account/actions";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/auth/validation";

export function WithdrawForm() {
  const [state, formAction] = useActionState(withdraw, initialFormState);
  return (
    <form action={formAction} className="max-w-md space-y-4" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}
      <Field
        label="確認のためパスワードを入力"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirm" className="size-4 accent-danger" />
          学習データがすべて削除され、元に戻せないことを理解しました
        </label>
        {state.fieldErrors?.confirm && <p className="mt-1 text-xs font-medium text-danger">{state.fieldErrors.confirm}</p>}
      </div>
      <SubmitButton variant="danger" pendingLabel="削除中…">
        アカウントを削除する
      </SubmitButton>
    </form>
  );
}
